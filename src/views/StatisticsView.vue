<template>
  <PageLayout title="统计信息">
    <el-card class="statistics">
      <template #header>
        <div class="card-header">
          <span>系统统计</span>
        </div>
      </template>

      <el-row :gutter="20">
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ recordStore.records.length }}</div>
            <div class="stat-label">总病历数</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ recordStore.draftRecords.length }}</div>
            <div class="stat-label">草稿</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ recordStore.completedRecords.length }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-item">
            <div class="stat-value">{{ templateStore.templates.length }}</div>
            <div class="stat-label">模板数</div>
          </div>
        </el-col>
      </el-row>
    </el-card>
  </PageLayout>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRecordStore } from '@/stores/record'
import { useTemplateStore } from '@/stores/template'
import PageLayout from '@/components/PageLayout.vue'

const recordStore = useRecordStore()
const templateStore = useTemplateStore()

onMounted(async () => {
  await Promise.all([
    recordStore.loadRecords(),
    templateStore.loadTemplates()
  ])
})
</script>

<style scoped>
.statistics .stat-item {
  text-align: center;
  padding: 15px;
  background: #f5f7fa;
  border-radius: 8px;
}

.statistics .stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
}

.statistics .stat-label {
  margin-top: 5px;
  color: #606266;
  font-size: 12px;
}
</style>