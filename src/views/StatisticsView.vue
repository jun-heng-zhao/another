<!--
  StatisticsView.vue
  统计信息页面组件
  
  功能：
  1. 显示系统统计数据（总病历数、草稿数、已完成数、模板数）
  2. 提供数据分析功能，支持从病历中提取关键字信息并导出到Excel
  3. 支持多种病历选择方式：全选、按分类选择、手动选择
  
  技术实现：
  - 使用Vue 3 Composition API
  - 集成Element Plus UI组件库
  - 使用XLSX库处理Excel文件
  - 使用file-saver库处理文件下载
-->

<template>
  <!-- 页面布局组件，设置页面标题为"统计信息" -->
  <PageLayout title="统计信息">
    <!-- 系统统计卡片 -->
    <el-card class="statistics">
      <template #header>
        <div class="card-header">
          <span>系统统计</span>
        </div>
      </template>

      <!-- 统计数据网格 -->
      <el-row :gutter="20">
        <!-- 总病历数统计项 -->
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ recordStore.records.length }}</div>
            <div class="stat-label">总病历数</div>
          </div>
        </el-col>
        <!-- 草稿数统计项 -->
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ recordStore.draftRecords.length }}</div>
            <div class="stat-label">草稿</div>
          </div>
        </el-col>
        <!-- 已完成病历数统计项 -->
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ recordStore.completedRecords.length }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </el-col>
        <!-- 模板数统计项 -->
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ templateStore.templates.length }}</div>
            <div class="stat-label">模板数</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 数据分析卡片 -->
    <el-card class="data-analysis" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>数据分析</span>
        </div>
      </template>

      <!-- 数据分析表单 -->
      <el-form :model="analysisForm" label-width="120px">
        <!-- 病历选择方式 -->
        <el-form-item label="病历选择方式">
          <el-radio-group v-model="analysisForm.selectionMode" @change="handleSelectionModeChange">
            <el-radio label="all">全选</el-radio>
            <el-radio label="category">按分类选择</el-radio>
            <el-radio label="manual">手动选择</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 分类选择（仅当选择方式为按分类选择时显示） -->
        <el-form-item v-if="analysisForm.selectionMode === 'category'" label="选择分类">
          <el-select v-model="analysisForm.categoryId" placeholder="请选择分类">
            <el-option
              v-for="category in recordStore.categories"
              :key="category.id"
              :label="category.name"
              :value="category.id"
            />
          </el-select>
        </el-form-item>

        <!-- 病历选择（仅当选择方式为手动选择时显示） -->
        <el-form-item v-if="analysisForm.selectionMode === 'manual'" label="选择病历">
          <el-select
            v-model="analysisForm.recordIds"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="请选择病历"
            style="width: 100%"
          >
            <el-option
              v-for="record in recordStore.records"
              :key="record.recordId"
              :label="record.recordName || record.templateName"
              :value="record.recordId"
            />
          </el-select>
        </el-form-item>

        <!-- 关键字输入 -->
        <el-form-item label="关键字">
          <el-input
            v-model="analysisForm.keywords"
            placeholder="请输入关键字，多个关键字用逗号分隔"
          />
        </el-form-item>

        <!-- 提取并导出按钮 -->
        <el-form-item>
          <el-button type="primary" @click="extractAndExport">提取并导出到Excel</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </PageLayout>
</template>

<script setup lang="ts">
// 导入Vue组合式API
import { ref, onMounted } from 'vue'
// 导入状态管理store
import { useRecordStore } from '@/stores/record'
import { useTemplateStore } from '@/stores/template'
// 导入页面布局组件
import PageLayout from '@/components/PageLayout.vue'
// 导入XLSX库用于Excel文件处理
import * as XLSX from 'xlsx'
// 导入file-saver库用于文件下载
import { saveAs } from 'file-saver'

// 初始化状态管理store
const recordStore = useRecordStore()
const templateStore = useTemplateStore()

// 数据分析表单数据
const analysisForm = ref({
  // 选择模式：all（全选）、category（按分类选择）、manual（手动选择）
  selectionMode: 'all' as 'all' | 'category' | 'manual',
  // 分类ID（当选择模式为category时使用）
  categoryId: '',
  // 病历ID数组（当选择模式为manual时使用）
  recordIds: [] as string[],
  // 关键字（多个关键字用逗号分隔）
  keywords: ''
})

/**
 * 组件挂载时执行
 * 加载病历和模板数据
 */
onMounted(async () => {
  await Promise.all([
    recordStore.loadRecords(),
    templateStore.loadTemplates()
  ])
})

/**
 * 处理选择模式变更
 * 当选择模式变更时，清空相关的选择数据
 */
const handleSelectionModeChange = () => {
  if (analysisForm.value.selectionMode === 'category') {
    analysisForm.value.recordIds = []
  } else if (analysisForm.value.selectionMode === 'manual') {
    analysisForm.value.categoryId = ''
  }
}

/**
 * 提取关键字信息并导出到Excel
 * 1. 根据选择模式获取要分析的病历
 * 2. 提取关键字
 * 3. 从病历中提取包含关键字的信息
 * 4. 生成Excel文件并下载
 */
const extractAndExport = () => {
  // 1. 获取要分析的病历
  let records = [] as any[]
  if (analysisForm.value.selectionMode === 'all') {
    records = recordStore.records
  } else if (analysisForm.value.selectionMode === 'category') {
    records = recordStore.records.filter(record => record.category === analysisForm.value.categoryId)
  } else if (analysisForm.value.selectionMode === 'manual') {
    records = recordStore.records.filter(record => analysisForm.value.recordIds.includes(record.recordId))
  }

  // 2. 提取关键字
  const keywords = analysisForm.value.keywords
    .split(',')
    .map(keyword => keyword.trim())
    .filter(keyword => keyword)

  // 3. 提取信息
  const extractedData = records.map(record => {
    // 基础信息
    const result: any = {
      病历名称: record.recordName || record.templateName,
      模板名称: record.templateName,
      创建时间: record.createdAt,
      更新时间: record.updatedAt,
      状态: record.status
    }

    // 提取关键字信息
    keywords.forEach(keyword => {
      const foundValues = []
      // 搜索病历字段
      for (const [key, value] of Object.entries(record.fields)) {
        if (typeof value === 'string' && value.includes(keyword)) {
          foundValues.push(`${key}: ${value}`)
        }
      }
      result[keyword] = foundValues.join('; ')
    })

    return result
  })

  // 4. 导出到Excel
  const worksheet = XLSX.utils.json_to_sheet(extractedData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '数据分析')
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  saveAs(dataBlob, `病历数据分析_${new Date().toISOString().slice(0, 10)}.xlsx`)
}
</script>

<style scoped>
/* 统计项样式 */
.statistics .stat-item {
  text-align: center;
  padding: 15px;
  background: #f5f7fa;
  border-radius: 8px;
}

/* 统计值样式 */
.statistics .stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
}

/* 统计标签样式 */
.statistics .stat-label {
  margin-top: 5px;
  color: #606266;
  font-size: 12px;
}

/* 数据分析卡片样式 */
.data-analysis {
  margin-top: 20px;
}
</style>