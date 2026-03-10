<template>
  <div class="home-view">
    <el-alert
      v-if="!settingsStore.isUserConfigured"
      title="欢迎使用病历书写系统"
      type="info"
      :closable="false"
      style="margin-bottom: 20px;"
    >
      <template #default>
        <p>首次使用需要设置您的基本信息</p>
        <el-button type="primary" @click="router.push('/setup')" style="margin-top: 10px;">
          立即设置
        </el-button>
      </template>
    </el-alert>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-card class="quick-actions">
          <template #header>
            <div class="card-header">
              <span>快捷操作</span>
            </div>
          </template>

          <div class="action-buttons">
            <el-button type="primary" class="action-btn" @click="createNewRecord">
              <el-icon><DocumentAdd /></el-icon>
              <span>新建病历</span>
            </el-button>

            <el-button class="action-btn" @click="goToTemplates">
              <el-icon><DocumentCopy /></el-icon>
              <span>模板管理</span>
            </el-button>

            <el-button class="action-btn" @click="goToWordLibrary">
              <el-icon><Collection /></el-icon>
              <span>词库管理</span>
            </el-button>

            <el-button class="action-btn" @click="goToSettings">
              <el-icon><Setting /></el-icon>
              <span>系统设置</span>
            </el-button>

            <el-button v-if="!settingsStore.isUserConfigured" type="warning" class="action-btn" @click="router.push('/setup')">
              <el-icon><User /></el-icon>
              <span>用户设置</span>
            </el-button>
          </div>
        </el-card>


      </el-col>

      <el-col :span="12">
        <el-card class="user-info">
          <template #header>
            <div class="card-header">
              <span>用户信息</span>
            </div>
          </template>

          <div class="info-item">
            <span class="label">用户ID：</span>
            <span>{{ settingsStore.settings.userId }}</span>
          </div>
          <div class="info-item">
            <span class="label">姓名：</span>
            <span>{{ settingsStore.settings.userName }}</span>
          </div>
          <div class="info-item">
            <span class="label">科室：</span>
            <span>{{ settingsStore.settings.department }}</span>
          </div>
          <div class="info-item">
            <span class="label">默认模板：</span>
            <span>{{ defaultTemplateName }}</span>
          </div>
          <div class="info-item">
            <span class="label">默认输入方式：</span>
            <span>{{ inputModeText }}</span>
          </div>
          <div class="info-item">
            <span class="label">分类数量：</span>
            <span>{{ recordStore.categories.length }}</span>
          </div>
        </el-card>

        <el-card class="system-info" style="margin-top: 20px;">
          <template #header>
            <div class="card-header">
              <span>系统信息</span>
            </div>
          </template>

          <div class="info-item">
            <span class="label">版本：</span>
            <span>1.0.0</span>
          </div>
          <div class="info-item">
            <span class="label">最后更新：</span>
            <span>{{ lastUpdated }}</span>
          </div>
          <div class="info-item">
            <span class="label">使用说明：</span>
            <span>病历管理已移至左侧导航栏</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 病历分类和列表 -->
    <el-card class="records-management" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>病历管理</span>
          <el-button type="primary" size="small" @click="createNewRecord">
            <el-icon><DocumentAdd /></el-icon>
            新建病历
          </el-button>
        </div>
      </template>

      <div class="categories-container">
        <!-- 未分类病历 -->
        <div class="category-section">
          <div class="category-header">
            <h3>未分类</h3>
            <el-button size="small" @click="createRecordInCategory('')">
              <el-icon><Plus /></el-icon>
              新建病历
            </el-button>
          </div>
          <el-table :data="uncategorizedRecords" style="width: 100%; margin-top: 10px;" border>
            <el-table-column prop="recordName" label="病历名称" min-width="200" sortable>
              <template #default="{ row }">
                <el-input
                  v-if="editingRecordId === row.recordId"
                  v-model="editingRecordName"
                  @blur="saveRecordName(row.recordId)"
                  @keyup.enter="saveRecordName(row.recordId)"
                  @keyup.esc="cancelEditRecordName"
                  ref="recordNameInput"
                  size="small"
                  style="width: 100%"
                />
                <span v-else class="record-name" @dblclick="startEditRecordName(row)">{{ row.recordName || row.templateName }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="templateName" label="模板" min-width="120" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag v-if="row.status === 'completed'" type="success" size="small">已完成</el-tag>
                <el-tag v-else type="warning" size="small">草稿</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="updatedAt" label="更新时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.updatedAt) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" @click="editRecord(row.recordId)">
                  <el-icon><EditPen /></el-icon>
                  编辑
                </el-button>
                <el-button size="small" type="danger" @click="deleteRecord(row.recordId)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="uncategorizedRecords.length === 0" description="暂无未分类病历" />
        </div>

        <!-- 分类病历 -->
        <div v-for="category in recordStore.categories" :key="category.id" class="category-section">
          <div class="category-header">
            <h3>{{ category.name }}</h3>
            <div class="category-actions">
              <el-button size="small" @click="createRecordInCategory(category.name)">
                <el-icon><Plus /></el-icon>
                新建病历
              </el-button>
              <el-button size="small" @click="showAddRecordToCategory(category.name)">
                <el-icon><Plus /></el-icon>
                添加病历
              </el-button>
              <el-dropdown @command="(cmd: string) => handleCategoryCommand(cmd, category)">
                <el-button size="small">
                  <el-icon><More /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="rename">重命名</el-dropdown-item>
                    <el-dropdown-item command="delete">删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
          <el-table :data="getRecordsByCategory(category.name)" style="width: 100%; margin-top: 10px;" border>
            <el-table-column prop="recordName" label="病历名称" min-width="200" sortable>
              <template #default="{ row }">
                <el-input
                  v-if="editingRecordId === row.recordId"
                  v-model="editingRecordName"
                  @blur="saveRecordName(row.recordId)"
                  @keyup.enter="saveRecordName(row.recordId)"
                  @keyup.esc="cancelEditRecordName"
                  ref="recordNameInput"
                  size="small"
                  style="width: 100%"
                />
                <span v-else class="record-name" @dblclick="startEditRecordName(row)">{{ row.recordName || row.templateName }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="templateName" label="模板" min-width="120" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag v-if="row.status === 'completed'" type="success" size="small">已完成</el-tag>
                <el-tag v-else type="warning" size="small">草稿</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="updatedAt" label="更新时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.updatedAt) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" @click="editRecord(row.recordId)">
                  <el-icon><EditPen /></el-icon>
                  编辑
                </el-button>
                <el-button size="small" type="danger" @click="deleteRecord(row.recordId)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="getRecordsByCategory(category.name).length === 0" description="暂无病历" />
          
          <!-- 递归显示子分类 -->
          <template v-if="category.children && category.children.length > 0">
            <div v-for="subCategory in category.children" :key="subCategory.id" class="category-section sub-category">
              <div class="category-header">
                <h3>{{ subCategory.name }}</h3>
                <div class="category-actions">
                  <el-button size="small" @click="createRecordInCategory(subCategory.name)">
                    <el-icon><Plus /></el-icon>
                    新建病历
                  </el-button>
                  <el-button size="small" @click="showAddRecordToCategory(subCategory.name)">
                    <el-icon><Plus /></el-icon>
                    添加病历
                  </el-button>
                  <el-dropdown @command="(cmd: string) => handleCategoryCommand(cmd, subCategory)">
                    <el-button size="small">
                      <el-icon><More /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="rename">重命名</el-dropdown-item>
                        <el-dropdown-item command="delete">删除</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>
              <el-table :data="getRecordsByCategory(subCategory.name)" style="width: 100%; margin-top: 10px;" border>
                <el-table-column prop="recordName" label="病历名称" min-width="200" sortable>
                  <template #default="{ row }">
                    <el-input
                      v-if="editingRecordId === row.recordId"
                      v-model="editingRecordName"
                      @blur="saveRecordName(row.recordId)"
                      @keyup.enter="saveRecordName(row.recordId)"
                      @keyup.esc="cancelEditRecordName"
                      ref="recordNameInput"
                      size="small"
                      style="width: 100%"
                    />
                    <span v-else class="record-name" @dblclick="startEditRecordName(row)">{{ row.recordName || row.templateName }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="templateName" label="模板" min-width="120" />
                <el-table-column prop="status" label="状态" width="80">
                  <template #default="{ row }">
                    <el-tag v-if="row.status === 'completed'" type="success" size="small">已完成</el-tag>
                    <el-tag v-else type="warning" size="small">草稿</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="updatedAt" label="更新时间" width="180">
                  <template #default="{ row }">
                    {{ formatDate(row.updatedAt) }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120" fixed="right">
                  <template #default="{ row }">
                    <el-button size="small" type="primary" @click="editRecord(row.recordId)">
                      <el-icon><EditPen /></el-icon>
                      编辑
                    </el-button>
                    <el-button size="small" type="danger" @click="deleteRecord(row.recordId)">
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-empty v-if="getRecordsByCategory(subCategory.name).length === 0" description="暂无病历" />
            </div>
          </template>
        </div>
      </div>
    </el-card>

    <!-- 重命名分类对话框 -->
    <el-dialog
      v-model="renameCategoryDialogVisible"
      title="重命名分类"
      width="30%"
    >
      <el-form :model="renameCategoryForm" label-width="80px">
        <el-form-item label="分类名称">
          <el-input v-model="renameCategoryForm.name" placeholder="请输入新的分类名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="renameCategoryDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmRenameCategory">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 删除分类确认对话框 -->
    <el-dialog
      v-model="deleteCategoryDialogVisible"
      title="确认删除"
      width="30%"
    >
      <p>确定要删除分类 "{{ selectedCategory.name }}" 吗？</p>
      <p style="color: #f56c6c;">删除分类将不会删除该分类下的病历，病历将变为未分类状态。</p>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="deleteCategoryDialogVisible = false">取消</el-button>
          <el-button type="danger" @click="confirmDeleteCategory">确定删除</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 添加病历到分类对话框 -->
    <el-dialog
      v-model="addRecordToCategoryDialogVisible"
      title="添加病历到分类"
      width="500px"
    >
      <el-form :model="addRecordForm" label-width="80px">
        <el-form-item label="选择病历">
          <el-select v-model="addRecordForm.recordId" placeholder="请选择病历" style="width: 100%">
            <el-option
              v-for="record in availableRecords"
              :key="record.recordId"
              :label="record.recordName || record.templateName"
              :value="record.recordId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="目标分类">
          <el-input v-model="addRecordForm.category" disabled />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="addRecordToCategoryDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="addRecordToCategory">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { useTemplateStore } from '@/stores/template'
import { useRecordStore } from '@/stores/record'
import { useWordLibraryStore } from '@/stores/wordLibrary'
import {
  DocumentAdd,
  DocumentCopy,
  Collection,
  Setting,
  User,
  Plus,
  EditPen,
  Delete,
  More
} from '@element-plus/icons-vue'

const router = useRouter()
const settingsStore = useSettingsStore()
const templateStore = useTemplateStore()
const recordStore = useRecordStore()
const wordLibraryStore = useWordLibraryStore()

// 编辑病历名称相关
const editingRecordId = ref('')
const editingRecordName = ref('')
const recordNameInput = ref()

// 分类管理相关
const renameCategoryDialogVisible = ref(false)
const deleteCategoryDialogVisible = ref(false)
const addRecordToCategoryDialogVisible = ref(false)
const selectedCategory = ref<any>(null)
const renameCategoryForm = ref({ name: '' })
const addRecordForm = ref({ recordId: '', category: '' })

// 加载数据
onMounted(async () => {
  await settingsStore.loadSettings()

  await Promise.all([
    templateStore.loadTemplates(),
    recordStore.loadRecords(),
    wordLibraryStore.loadWordLibrary()
  ])
})

// 默认模板名称
const defaultTemplateName = computed(() => {
  const template = templateStore.defaultTemplate
  return template?.templateName || '未设置'
})

// 输入模式文本
const inputModeText = computed(() => {
  return settingsStore.settings.defaultInputMode === 'voice' ? '语音输入' : '选择输入'
})

// 最后更新时间
const lastUpdated = computed(() => {
  return new Date().toLocaleDateString('zh-CN')
})

// 未分类病历
const uncategorizedRecords = computed(() => {
  return recordStore.records.filter(record => !record.category)
})

// 可添加到分类的病历（未分类的病历）
const availableRecords = computed(() => {
  return recordStore.records.filter(record => !record.category)
})

// 按分类获取病历
const getRecordsByCategory = (category: string) => {
  return recordStore.records.filter(record => record.category === category)
}

// 新建病历
const createNewRecord = () => {
  router.push('/record/new')
}

// 在指定分类中创建病历
const createRecordInCategory = (category: string) => {
  router.push(`/record/new?category=${encodeURIComponent(category)}`)
}

// 编辑病历
const editRecord = (recordId: string) => {
  router.push(`/record/${recordId}`)
}

// 删除病历
const deleteRecord = (recordId: string) => {
  ElMessageBox.confirm('确定删除此病历吗？', '删除提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    recordStore.deleteRecord(recordId)
    ElMessage.success('病历删除成功')
  }).catch(() => {
    // 取消删除
  })
}

// 开始编辑病历名称
const startEditRecordName = (row: any) => {
  editingRecordId.value = row.recordId
  editingRecordName.value = row.recordName || row.templateName
  nextTick(() => {
    if (recordNameInput.value) {
      (recordNameInput.value as any).focus()
    }
  })
}

// 保存病历名称
const saveRecordName = (recordId: string) => {
  const record = recordStore.records.find(r => r.recordId === recordId)
  if (record) {
    record.recordName = editingRecordName.value.trim()
    recordStore.saveRecord(record)
    ElMessage.success('病历名称保存成功')
  }
  editingRecordId.value = ''
  editingRecordName.value = ''
}

// 取消编辑病历名称
const cancelEditRecordName = () => {
  editingRecordId.value = ''
  editingRecordName.value = ''
}

// 处理分类命令
const handleCategoryCommand = (command: string, category: any) => {
  selectedCategory.value = category
  switch (command) {
    case 'rename':
      renameCategoryForm.value.name = category.name
      renameCategoryDialogVisible.value = true
      break
    case 'delete':
      deleteCategoryDialogVisible.value = true
      break
  }
}

// 确认重命名分类
const confirmRenameCategory = () => {
  if (!renameCategoryForm.value.name.trim()) {
    ElMessage.error('请输入分类名称')
    return
  }
  
  recordStore.renameCategory(selectedCategory.value.id, renameCategoryForm.value.name.trim())
  ElMessage.success('分类重命名成功')
  renameCategoryDialogVisible.value = false
  renameCategoryForm.value.name = ''
}

// 确认删除分类
const confirmDeleteCategory = () => {
  recordStore.deleteCategory(selectedCategory.value.id)
  ElMessage.success('分类删除成功')
  deleteCategoryDialogVisible.value = false
}

// 显示添加病历到分类对话框
const showAddRecordToCategory = (category: string) => {
  addRecordForm.value.category = category
  addRecordForm.value.recordId = ''
  addRecordToCategoryDialogVisible.value = true
}

// 添加病历到分类
const addRecordToCategory = () => {
  if (!addRecordForm.value.recordId || !addRecordForm.value.category) {
    ElMessage.error('请选择病历和分类')
    return
  }
  
  const record = recordStore.records.find(r => r.recordId === addRecordForm.value.recordId)
  if (record) {
    record.category = addRecordForm.value.category
    recordStore.saveRecord(record)
    ElMessage.success('病历添加到分类成功')
    addRecordToCategoryDialogVisible.value = false
  } else {
    ElMessage.error('未找到病历')
  }
}

// 跳转到模板管理
const goToTemplates = () => {
  router.push('/templates')
}

// 跳转到词库管理
const goToWordLibrary = () => {
  router.push('/word-library')
}

// 跳转到系统设置
const goToSettings = () => {
  router.push('/settings')
}

// 格式化日期
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<style scoped>
.home-view {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.quick-actions .action-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.action-btn {
  width: 100%;
  justify-content: flex-start;
  padding: 12px 20px;
}

.action-btn .el-icon {
  margin-right: 8px;
}

.user-info .info-item,
.system-info .info-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #ebeef5;
}

.user-info .info-item:last-child,
.system-info .info-item:last-child {
  border-bottom: none;
}

.user-info .label,
.system-info .label {
  color: #606266;
  font-weight: bold;
}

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

/* 病历管理样式 */
.records-management {
  margin-top: 20px;
}

.categories-container {
  margin-top: 20px;
}

.category-section {
  margin-bottom: 30px;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.category-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.category-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.category-actions {
  display: flex;
  gap: 10px;
}

.category-actions .el-button {
  font-size: 12px;
  padding: 6px 12px;
}

.record-name {
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 2px;
  transition: all 0.3s;
}

.record-name:hover {
  background: #e6f7ff;
}

/* 表格样式 */
:deep(.el-table) {
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid #ebeef5;
}

:deep(.el-table__header th) {
  background-color: #fafafa;
  font-weight: bold;
  border-bottom: 1px solid #ebeef5;
}

:deep(.el-table__row) {
  border-bottom: 1px solid #ebeef5;
  height: 60px;
}

:deep(.el-table__row:hover) {
  background-color: #f5f7fa;
}

:deep(.el-table__body tr:last-child td) {
  border-bottom: none;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .category-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .category-actions {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .home-view {
    padding: 10px;
  }
  
  .category-section {
    padding: 15px;
  }
  
  :deep(.el-table) {
    font-size: 12px;
  }
  
  :deep(.el-table__column) {
    min-width: 100px;
  }
}
</style>
