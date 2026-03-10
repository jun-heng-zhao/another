<template>
  <el-config-provider>
    <div class="app-container">
      <!-- 顶部门诊信息 -->
      <el-header v-if="showHeader" class="app-header">
        <div class="header-left">
          <h1 class="app-title">病历书写系统</h1>
        </div>
        <div class="header-center">
          <div class="department-info" v-if="settingsStore.settings.department">
            <el-icon><Location /></el-icon>
            <span>{{ settingsStore.settings.department }}</span>
          </div>
          <div class="doctor-info" v-if="settingsStore.settings.userName">
            <el-icon><User /></el-icon>
            <span>{{ settingsStore.settings.userName }}</span>
          </div>
          <div class="date-info">
            <el-icon><Calendar /></el-icon>
            <span>{{ currentDate }}</span>
          </div>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-icon><Setting /></el-icon>
              <span>菜单</span>
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="settings">系统设置</el-dropdown-item>
                <el-dropdown-item command="templates">模板管理</el-dropdown-item>
                <el-dropdown-item command="wordLibrary">词库管理</el-dropdown-item>
                <el-dropdown-item divided command="home">返回首页</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <div class="app-body" v-if="showHeader">
        <!-- 左侧功能导航 -->
        <el-aside class="app-sidebar">
          <el-menu
            :default-active="activeMenu"
            class="sidebar-menu"
            @select="handleMenuSelect"
          >

            

            
            <el-sub-menu index="records">
              <template #title>
                <el-icon><Document /></el-icon>
                <span>病历管理</span>
              </template>
              <!-- 全部病历作为子菜单 -->
              <el-sub-menu index="all-records">
                <template #title>
                  <div style="display: flex; align-items: center; width: 100%;">
                    <el-icon style="margin-right: 10px;"><Document /></el-icon>
                    <span style="flex: 1;">全部病历</span>
                    <el-dropdown @command="handleRecordCommand">
                      <el-button type="text" size="small">
                        <el-icon><Plus /></el-icon>
                      </el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="createCategory">创建分类</el-dropdown-item>
                          <el-dropdown-item command="createRecord">新建病历</el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </div>
                </template>
                
                <!-- 未分类病历 -->
                <el-sub-menu index="uncategorized">
                  <template #title>
                    <div style="display: flex; align-items: center;">
                    <el-icon style="margin-right: 10px;"><Document /></el-icon>
                    <span>未分类</span>
                    </div>
                  </template>
                  <el-menu-item 
                    v-for="record in uncategorizedRecords" 
                    :key="record.recordId"
                    :index="`/record/${record.recordId}`"
                  >
                    <div class="record-item" @contextmenu.prevent="showRecordContextMenu($event, record)">
                      <span>{{ record.recordName || record.templateName }}</span>
                      <el-tag v-if="record.status === 'completed'" type="success" size="small" style="margin-left: 10px;">已完成</el-tag>
                      <el-tag v-else type="warning" size="small" style="margin-left: 10px;">未完成</el-tag>
                      <span class="record-date">{{ formatDate(record.updatedAt) }}</span>
                    </div>
                  </el-menu-item>
                </el-sub-menu>
                
                <!-- 动态分类 -->
                <template v-for="category in recordStore.categories" :key="category.id">
                  <el-sub-menu :index="`category-${category.id}`">
                    <template #title>
                      <div class="category-title" @contextmenu.prevent="showCategoryContextMenu($event, category)">
                        <el-icon style="margin-right: 10px;"><Folder /></el-icon>
                        <span>{{ category.name }}</span>
                        <el-dropdown @command="(cmd: string) => handleCategoryCommand(cmd, category)">
                          <el-button 
                            type="text" 
                            size="small"
                            style="margin-left: 10px;"
                          >
                            <el-icon><Plus /></el-icon>
                          </el-button>
                          <template #dropdown>
                            <el-dropdown-menu>
                              <el-dropdown-item command="addRecord">添加病历</el-dropdown-item>
                              <el-dropdown-item command="createRecord">新建病历</el-dropdown-item>
                              <el-dropdown-item command="addSubCategory">添加子分类</el-dropdown-item>
                            </el-dropdown-menu>
                          </template>
                        </el-dropdown>
                      </div>
                    </template>
                    <!-- 分类下的病历 -->
                    <el-menu-item 
                      v-for="record in recordStore.getRecordsByCategory(category.name)" 
                      :key="record.recordId"
                      :index="`/record/${record.recordId}`"
                    >
                      <div class="record-item" @contextmenu.prevent="showRecordContextMenu($event, record)">
                        <span>{{ record.recordName || record.templateName }}</span>
                        <el-tag v-if="record.status === 'completed'" type="success" size="small" style="margin-left: 10px;">已完成</el-tag>
                        <el-tag v-else type="warning" size="small" style="margin-left: 10px;">未完成</el-tag>
                        <span class="record-date">{{ formatDate(record.updatedAt) }}</span>
                      </div>
                    </el-menu-item>
                    <!-- 递归显示子分类 -->
                    <template v-if="category.children && category.children.length > 0">
                      <template v-for="subCategory in category.children" :key="subCategory.id">
                        <el-sub-menu :index="`category-${subCategory.id}`">
                          <template #title>
                            <div class="category-title" @contextmenu.prevent="showCategoryContextMenu($event, subCategory)">
                              <el-icon style="margin-right: 10px;"><Folder /></el-icon>
                              <span>{{ subCategory.name }}</span>
                              <el-dropdown @command="(cmd: string) => handleCategoryCommand(cmd, subCategory)">
                                <el-button 
                                  type="text" 
                                  size="small"
                                  style="margin-left: 10px;"
                                >
                                  <el-icon><Plus /></el-icon>
                                </el-button>
                                <template #dropdown>
                                  <el-dropdown-menu>
                                    <el-dropdown-item command="addRecord">添加病历</el-dropdown-item>
                                    <el-dropdown-item command="createRecord">新建病历</el-dropdown-item>
                                    <el-dropdown-item command="addSubCategory">添加子分类</el-dropdown-item>
                                  </el-dropdown-menu>
                                </template>
                              </el-dropdown>
                            </div>
                          </template>
                          <!-- 子分类下的病历 -->
                          <el-menu-item 
                            v-for="record in recordStore.getRecordsByCategory(subCategory.name)" 
                            :key="record.recordId"
                            :index="`/record/${record.recordId}`"
                          >
                            <div class="record-item" @contextmenu.prevent="showRecordContextMenu($event, record)">
                              <span>{{ record.recordName || record.templateName }}</span>
                              <el-tag v-if="record.status === 'completed'" type="success" size="small" style="margin-left: 10px;">已完成</el-tag>
                              <el-tag v-else type="warning" size="small" style="margin-left: 10px;">未完成</el-tag>
                              <span class="record-date">{{ formatDate(record.updatedAt) }}</span>
                            </div>
                          </el-menu-item>
                          <!-- 递归显示更深层次的子分类 -->
                          <template v-if="subCategory.children && subCategory.children.length > 0">
                            <template v-for="deepSubCategory in subCategory.children" :key="deepSubCategory.id">
                              <el-sub-menu :index="`category-${deepSubCategory.id}`">
                                <template #title>
                                  <div class="category-title" @contextmenu.prevent="showCategoryContextMenu($event, deepSubCategory)">
                                    <span style="width: 20px; margin-right: 10px;"></span> <!-- 图标占位符 -->
                                    <span>{{ deepSubCategory.name }}</span>
                                    <el-dropdown @command="(cmd: string) => handleCategoryCommand(cmd, deepSubCategory)">
                                      <el-button 
                                        type="text" 
                                        size="small"
                                        style="margin-left: 10px;"
                                      >
                                        <el-icon><Plus /></el-icon>
                                      </el-button>
                                      <template #dropdown>
                                        <el-dropdown-menu>
                                          <el-dropdown-item command="addRecord">添加病历</el-dropdown-item>
                                          <el-dropdown-item command="createRecord">新建病历</el-dropdown-item>
                                          <el-dropdown-item command="addSubCategory">添加子分类</el-dropdown-item>
                                        </el-dropdown-menu>
                                      </template>
                                    </el-dropdown>
                                  </div>
                                </template>
                                <!-- 深层子分类下的病历 -->
                                <el-menu-item 
                                  v-for="record in recordStore.getRecordsByCategory(deepSubCategory.name)" 
                                  :key="record.recordId"
                                  :index="`/record/${record.recordId}`"
                                >
                                  <div class="record-item" @contextmenu.prevent="showRecordContextMenu($event, record)">
                                    <span>{{ record.recordName || record.templateName }}</span>
                                    <el-tag v-if="record.status === 'completed'" type="success" size="small" style="margin-left: 10px;">已完成</el-tag>
                                    <el-tag v-else type="warning" size="small" style="margin-left: 10px;">未完成</el-tag>
                                    <span class="record-date">{{ formatDate(record.updatedAt) }}</span>
                                  </div>
                                </el-menu-item>
                                <!-- 继续递归显示更深层次的子分类 -->
                                <template v-if="deepSubCategory.children && deepSubCategory.children.length > 0">
                                  <template v-for="deepestSubCategory in deepSubCategory.children" :key="deepestSubCategory.id">
                                    <el-sub-menu :index="`category-${deepestSubCategory.id}`">
                                      <template #title>
                                        <div class="category-title" @contextmenu.prevent="showCategoryContextMenu($event, deepestSubCategory)">
                                  <el-icon style="margin-right: 10px;"><Folder /></el-icon>
                                  <span>{{ deepestSubCategory.name }}</span>
                                          <el-dropdown @command="(cmd: string) => handleCategoryCommand(cmd, deepestSubCategory)">
                                            <el-button 
                                              type="text" 
                                              size="small"
                                              style="margin-left: 10px;"
                                            >
                                              <el-icon><Plus /></el-icon>
                                            </el-button>
                                            <template #dropdown>
                                              <el-dropdown-menu>
                                                <el-dropdown-item command="addRecord">添加病历</el-dropdown-item>
                                                <el-dropdown-item command="createRecord">新建病历</el-dropdown-item>
                                                <el-dropdown-item command="addSubCategory">添加子分类</el-dropdown-item>
                                              </el-dropdown-menu>
                                            </template>
                                          </el-dropdown>
                                        </div>
                                      </template>
                                      <!-- 最深层子分类下的病历 -->
                                      <el-menu-item 
                                        v-for="record in recordStore.getRecordsByCategory(deepestSubCategory.name)" 
                                        :key="record.recordId"
                                        :index="`/record/${record.recordId}`"
                                      >
                                        <div class="record-item" @contextmenu.prevent="showRecordContextMenu($event, record)">
                                          <span>{{ record.recordName || record.templateName }}</span>
                                          <el-tag v-if="record.status === 'completed'" type="success" size="small" style="margin-left: 10px;">已完成</el-tag>
                                          <el-tag v-else type="warning" size="small" style="margin-left: 10px;">未完成</el-tag>
                                          <span class="record-date">{{ formatDate(record.updatedAt) }}</span>
                                        </div>
                                      </el-menu-item>
                                    </el-sub-menu>
                                  </template>
                                </template>
                              </el-sub-menu>
                            </template>
                          </template>
                        </el-sub-menu>
                      </template>
                    </template>
                  </el-sub-menu>
                </template>
              </el-sub-menu>
            </el-sub-menu>
            
            <el-menu-item index="/templates">
              <el-icon><DocumentCopy /></el-icon>
              <span>模板管理</span>
            </el-menu-item>
            
            <el-menu-item index="/word-library">
              <el-icon><Collection /></el-icon>
              <span>词库管理</span>
            </el-menu-item>
            
            <el-menu-item index="/statistics">
              <el-icon><DataAnalysis /></el-icon>
              <span>统计信息</span>
            </el-menu-item>
            
            <el-menu-item index="/settings">
              <el-icon><Setting /></el-icon>
              <span>系统设置</span>
            </el-menu-item>
          </el-menu>
        </el-aside>
        
        <!-- 中间主内容区域 -->
        <el-main class="app-main">
          <RouterView />
        </el-main>
      </div>
      <el-main v-else class="app-main">
        <RouterView />
      </el-main>

      <!-- 创建分类对话框 -->
      <el-dialog
        v-model="createCategoryDialogVisible"
        title="创建分类"
        width="30%"
      >
        <el-form :model="categoryForm" label-width="80px">
          <el-form-item label="分类名称">
            <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="createCategoryDialogVisible = false">取消</el-button>
            <el-button type="primary" @click="createCategory">确定</el-button>
          </span>
        </template>
      </el-dialog>

      <!-- 添加病历到分类对话框 -->
      <el-dialog
        v-model="addRecordToCategoryDialogVisible"
        title="添加病历到分类"
        width="40%"
      >
        <el-form :model="addRecordForm" label-width="80px">
          <el-form-item label="选择模板">
            <el-select v-model="addRecordForm.templateId" placeholder="请选择模板">
              <el-option 
                v-for="template in templateStore.templates" 
                :key="template.templateId" 
                :label="template.templateName" 
                :value="template.templateId"
              />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="addRecordToCategoryDialogVisible = false">取消</el-button>
            <el-button type="primary" @click="addRecordToCategory">确定</el-button>
          </span>
        </template>
      </el-dialog>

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
        <p>确定要删除分类 "{{ selectedCategory?.name || selectedCategory }}" 吗？</p>
        <p style="color: #f56c6c;">删除分类将不会删除该分类下的病历，病历将变为未分类状态。</p>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="deleteCategoryDialogVisible = false">取消</el-button>
            <el-button type="danger" @click="confirmDeleteCategory">确定删除</el-button>
          </span>
        </template>
      </el-dialog>

      <!-- 分类管理右键菜单 -->
      <el-dropdown
        trigger="click"
        :hide-after="0"
        @visible-change="handleContextMenuVisibility"
      >
        <span class="context-menu-trigger" ref="contextMenuTrigger"></span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="renameCategory">
              <el-icon><EditPen /></el-icon> 重命名
            </el-dropdown-item>
            <el-dropdown-item @click="setDefaultTemplate">
              <el-icon><Document /></el-icon> 设置默认模板
            </el-dropdown-item>
            <el-dropdown-item @click="deleteCategory">
              <el-icon><Delete /></el-icon> 删除
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <!-- 病历右键菜单 -->
      <el-dropdown
        trigger="click"
        :hide-after="0"
        @visible-change="handleRecordContextMenuVisibility"
      >
        <span class="context-menu-trigger" ref="recordContextMenuTrigger"></span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="moveRecord">
              <el-icon><Right /></el-icon> 移动
            </el-dropdown-item>
            <el-dropdown-item @click="confirmDeleteRecord">
              <el-icon><Delete /></el-icon> 删除
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <!-- 设置分类默认模板对话框 -->
    <el-dialog
      v-model="setDefaultTemplateDialogVisible"
      title="设置默认模板"
      width="500px"
    >
      <el-form :model="defaultTemplateForm" label-position="left" label-width="100px">
        <el-form-item label="选择模板">
          <el-select v-model="defaultTemplateForm.templateId" placeholder="请选择模板" style="width: 100%;">
            <el-option 
              v-for="template in templateStore.templates" 
              :key="template.templateId" 
              :label="template.templateName" 
              :value="template.templateId"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="setDefaultTemplateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSetDefaultTemplate">确定</el-button>
      </template>
    </el-dialog>

    <!-- 添加子分类对话框 -->
    <el-dialog
      v-model="addSubCategoryDialogVisible"
      title="添加子分类"
      width="30%"
    >
      <el-form :model="addSubCategoryForm" label-width="80px">
        <el-form-item label="子分类名称">
          <el-input v-model="addSubCategoryForm.name" placeholder="请输入子分类名称" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addSubCategoryDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAddSubCategory">确定</el-button>
      </template>
    </el-dialog>

    <!-- 从未分类添加病历对话框 -->
    <el-dialog
      v-model="addFromUncategorizedDialogVisible"
      title="从未分类添加病历"
      width="40%"
    >
      <el-form :model="addRecordForm" label-width="80px">
        <el-form-item label="选择病历">
          <el-select v-model="addRecordForm.recordId" placeholder="请选择未分类病历" style="width: 100%;">
            <el-option 
              v-for="record in uncategorizedRecords" 
              :key="record.recordId" 
              :label="record.recordName || record.templateName" 
              :value="record.recordId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="目标分类">
          <el-input v-model="addRecordForm.category" disabled style="width: 100%;" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addFromUncategorizedDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="addRecordToCategory">确定</el-button>
      </template>
    </el-dialog>

    <!-- 移动病历对话框 -->
    <el-dialog
      v-model="moveRecordDialogVisible"
      title="移动病历"
      width="40%"
    >
      <el-form :model="moveRecordForm" label-width="80px">
        <el-form-item label="病历名称">
          <el-input :value="selectedRecord?.recordName || selectedRecord?.templateName" disabled style="width: 100%;" />
        </el-form-item>
        <el-form-item label="目标分类">
          <el-select v-model="moveRecordForm.targetCategory" placeholder="请选择目标分类" style="width: 100%;">
            <el-option 
              v-for="category in getAllCategoryNames()" 
              :key="category" 
              :label="category" 
              :value="category"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="moveRecordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMoveRecord">确定</el-button>
      </template>
    </el-dialog>
    </div>
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElConfigProvider, ElMessage, ElMessageBox } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { useRecordStore } from '@/stores/record'
import { useTemplateStore } from '@/stores/template'
import { ArrowDown, House, Document, DocumentCopy, Collection, Setting, Plus, EditPen, Delete, Location, User, Calendar, Folder, DataAnalysis } from '@element-plus/icons-vue'

// 路由和状态管理
const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const recordStore = useRecordStore()
const templateStore = useTemplateStore()

// 分类管理相关状态
const createCategoryDialogVisible = ref(false) // 创建分类对话框可见性
const addRecordToCategoryDialogVisible = ref(false) // 添加病历到分类对话框可见性
const renameCategoryDialogVisible = ref(false) // 重命名分类对话框可见性
const deleteCategoryDialogVisible = ref(false) // 删除分类对话框可见性
const setDefaultTemplateDialogVisible = ref(false) // 设置默认模板对话框可见性

// 表单数据
const defaultTemplateForm = ref({
  templateId: ''
})
const categoryForm = ref({ name: '' }) // 分类表单数据
const renameCategoryForm = ref({ name: '' }) // 重命名分类表单数据
const addRecordForm = ref({ templateId: '', category: '', recordId: '' }) // 添加病历到分类表单数据
const selectedCategory = ref<any>(null) // 选中的分类
const contextMenuTrigger = ref() // 上下文菜单触发器引用

// 添加子分类表单
const addSubCategoryForm = ref({ name: '' })
const addSubCategoryDialogVisible = ref(false)

// 从未分类添加病历对话框
const addFromUncategorizedDialogVisible = ref(false)
const uncategorizedRecords = computed(() => recordStore.getUncategorizedRecords())

// 病历右键菜单
const recordContextMenuVisible = ref(false)
const selectedRecord = ref<any>(null)
const recordContextMenuTrigger = ref()

// 移动病历对话框
const moveRecordDialogVisible = ref(false)
const moveRecordForm = ref({ recordId: '', targetCategory: '' })

// 当前日期
const currentDate = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
})

// 计算属性：是否显示头部
const showHeader = computed(() => {
  return route.path !== '/setup'
})

// 计算属性：当前激活的菜单
const activeMenu = computed(() => {
  const path = route.path
  if (path.startsWith('/records/')) {
    return path
  }
  return path || '/'
})

// 处理下拉菜单命令
const handleCommand = (command: string) => {
  switch (command) {
    case 'settings':
      router.push('/settings')
      break
    case 'templates':
      router.push('/templates')
      break
    case 'wordLibrary':
      router.push('/word-library')
      break
    case 'home':
      router.push('/')
      break
  }
}

// 处理病历管理命令
const handleRecordCommand = (command: string) => {
  switch (command) {
    case 'createCategory':
      showCreateCategoryMenu()
      break
    case 'createRecord':
      router.push('/record/new')
      break
  }
}

// 处理分类命令
const handleCategoryCommand = (command: string, category: any) => {
  switch (command) {
    case 'addRecord':
      // 从未分类添加病历
      addRecordForm.value.category = category.name
      addFromUncategorizedDialogVisible.value = true
      break
    case 'createRecord':
      router.push(`/record/new?category=${encodeURIComponent(category.name)}`)
      break
    case 'addSubCategory':
      // 添加子分类
      selectedCategory.value = category
      addSubCategoryDialogVisible.value = true
      break
  }
}

// 处理菜单选择
const handleMenuSelect = (key: string) => {
  router.push(key)
}

// 显示创建分类菜单
const showCreateCategoryMenu = () => {
  createCategoryDialogVisible.value = true
}

// 显示添加病历到分类菜单
const showAddRecordToCategoryMenu = (category: string) => {
  addRecordForm.value.category = category
  addRecordToCategoryDialogVisible.value = true
}

// 显示分类上下文菜单
const showCategoryContextMenu = (event: MouseEvent, category: any) => {
  event.preventDefault()
  selectedCategory.value = category
  
  // 定位上下文菜单
  if (contextMenuTrigger.value) {
    const trigger = contextMenuTrigger.value as HTMLElement
    trigger.style.position = 'fixed'
    trigger.style.left = event.clientX + 'px'
    trigger.style.top = event.clientY + 'px'
    trigger.click()
  }
}

// 处理上下文菜单可见性
const handleContextMenuVisibility = (visible: boolean) => {
  if (!visible && contextMenuTrigger.value) {
    const trigger = contextMenuTrigger.value as HTMLElement
    trigger.style.position = ''
    trigger.style.left = ''
    trigger.style.top = ''
  }
}

// 创建分类
const createCategory = () => {
  if (!categoryForm.value.name.trim()) {
    ElMessage.error('请输入分类名称')
    return
  }
  
  // 使用新的 addCategory 方法添加分类
  recordStore.addCategory(categoryForm.value.name.trim())
  ElMessage.success('分类创建成功')
  createCategoryDialogVisible.value = false
  categoryForm.value.name = ''
}

// 重命名分类
const renameCategory = () => {
  renameCategoryForm.value.name = selectedCategory.value.name
  renameCategoryDialogVisible.value = true
}

// 确认重命名分类
const confirmRenameCategory = () => {
  if (!renameCategoryForm.value.name.trim()) {
    ElMessage.error('请输入分类名称')
    return
  }
  
  // 重命名分类
  recordStore.renameCategory(selectedCategory.value.id, renameCategoryForm.value.name.trim())
  ElMessage.success('分类重命名成功')
  renameCategoryDialogVisible.value = false
  renameCategoryForm.value.name = ''
}

// 删除分类
const deleteCategory = () => {
  deleteCategoryDialogVisible.value = true
}

// 确认删除分类
const confirmDeleteCategory = () => {
  // 删除分类
  recordStore.deleteCategory(selectedCategory.value.id)
  ElMessage.success('分类删除成功')
  deleteCategoryDialogVisible.value = false
}

// 设置默认模板
const setDefaultTemplate = () => {
  // 打开设置默认模板对话框
  const currentDefaultTemplate = recordStore.getCategoryDefaultTemplate(selectedCategory.value.id)
  defaultTemplateForm.value.templateId = currentDefaultTemplate || ''
  setDefaultTemplateDialogVisible.value = true
}

// 确认设置默认模板
const confirmSetDefaultTemplate = () => {
  if (!defaultTemplateForm.value.templateId) {
    ElMessage.warning('请选择模板')
    return
  }
  
  // 设置分类默认模板
  recordStore.setCategoryDefaultTemplate(selectedCategory.value.id, defaultTemplateForm.value.templateId)
  ElMessage.success('默认模板设置成功')
  setDefaultTemplateDialogVisible.value = false
  defaultTemplateForm.value.templateId = ''
}

// 删除病历
const deleteRecord = async (recordId: string) => {
  ElMessageBox.confirm('确定删除此病历吗？', '删除提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const success = await recordStore.deleteRecord(recordId)
    if (success) {
      ElMessage.success('病历删除成功')
    } else {
      ElMessage.error('病历删除失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

// 添加病历到分类
const addRecordToCategory = () => {
  if (!addRecordForm.value.recordId || !addRecordForm.value.category) {
    ElMessage.error('请选择病历和分类')
    return
  }
  
  // 更新病历的分类
  recordStore.updateRecordCategory(addRecordForm.value.recordId, addRecordForm.value.category).then(success => {
    if (success) {
      ElMessage.success('病历添加到分类成功')
      addFromUncategorizedDialogVisible.value = false
      addRecordForm.value = { templateId: '', category: '', recordId: '' }
    } else {
      ElMessage.error('病历添加失败')
    }
  })
}

// 确认添加子分类
const confirmAddSubCategory = () => {
  if (!addSubCategoryForm.value.name.trim()) {
    ElMessage.error('请输入子分类名称')
    return
  }
  
  // 添加子分类
  recordStore.addCategory(addSubCategoryForm.value.name.trim(), selectedCategory.value.id)
  ElMessage.success('子分类创建成功')
  addSubCategoryDialogVisible.value = false
  addSubCategoryForm.value.name = ''
}

// 显示病历右键菜单
const showRecordContextMenu = (event: MouseEvent, record: any) => {
  event.preventDefault()
  selectedRecord.value = record
  
  // 定位上下文菜单
  if (recordContextMenuTrigger.value) {
    const trigger = recordContextMenuTrigger.value as HTMLElement
    trigger.style.position = 'fixed'
    trigger.style.left = event.clientX + 'px'
    trigger.style.top = event.clientY + 'px'
    trigger.click()
  }
}

// 处理病历右键菜单可见性
const handleRecordContextMenuVisibility = (visible: boolean) => {
  if (!visible && recordContextMenuTrigger.value) {
    const trigger = recordContextMenuTrigger.value as HTMLElement
    trigger.style.position = ''
    trigger.style.left = ''
    trigger.style.top = ''
  }
}

// 移动病历
const moveRecord = () => {
  if (selectedRecord.value) {
    moveRecordForm.value.recordId = selectedRecord.value.recordId
    moveRecordForm.value.targetCategory = ''
    moveRecordDialogVisible.value = true
  }
}

// 确认移动病历
const confirmMoveRecord = async () => {
  if (!moveRecordForm.value.recordId || !moveRecordForm.value.targetCategory) {
    ElMessage.error('请选择目标分类')
    return
  }
  
  const success = await recordStore.updateRecordCategory(moveRecordForm.value.recordId, moveRecordForm.value.targetCategory)
  if (success) {
    ElMessage.success('病历移动成功')
    moveRecordDialogVisible.value = false
    moveRecordForm.value = { recordId: '', targetCategory: '' }
  } else {
    ElMessage.error('病历移动失败')
  }
}

// 确认删除病历
const confirmDeleteRecord = () => {
  if (selectedRecord.value) {
    deleteRecord(selectedRecord.value.recordId)
  }
}

// 获取所有分类名称
const getAllCategoryNames = (): string[] => {
  const categoryNames: string[] = []
  
  const traverse = (categories: any[]) => {
    categories.forEach(category => {
      categoryNames.push(category.name)
      if (category.children && category.children.length > 0) {
        traverse(category.children)
      }
    })
  }
  
  traverse(recordStore.categories)
  return categoryNames
}

// 格式化日期
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 加载数据
onMounted(async () => {
  // 同时加载病历和模板数据
  await Promise.all([
    recordStore.loadRecords(),
    templateStore.loadTemplates()
  ])
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  height: 60px;
  padding: 0 20px;
}

.app-title {
  font-size: 20px;
  color: #409eff;
  margin: 0;
}

.header-center {
  display: flex;
  align-items: center;
  gap: 30px;
}

.department-info,
.doctor-info,
.date-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #606266;
  font-size: 14px;
  padding: 6px 16px;
  background: #f5f7fa;
  border-radius: 20px;
  border: 1px solid #e4e7ed;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.user-dropdown {
  cursor: pointer;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 5px;
}

.app-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.app-sidebar {
  width: 220px;
  background: #fff;
  border-right: 1px solid #e4e7ed;
  overflow-y: auto;
  transition: width 0.3s;
}

.sidebar-menu {
  height: 100%;
  border-right: none;
}

.sidebar-menu .el-menu-item {
  height: 48px;
  line-height: 48px;
  display: flex;
  align-items: center;
  padding-left: 20px !important;
}

.sidebar-menu .el-menu-item .el-icon {
  margin-right: 10px;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
}

.sidebar-menu .el-menu-item span {
  display: flex;
  align-items: center;
}

.sidebar-menu .el-sub-menu__title {
  height: 48px;
  line-height: 48px;
  display: flex;
  align-items: center;
  padding-left: 20px !important;
}

.sidebar-menu .el-sub-menu__title .el-icon {
  margin-right: 10px;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
}

/* 确保子菜单标题的文字与普通菜单项对齐 */
.sidebar-menu .el-sub-menu__title span {
  display: flex;
  align-items: center;
}

/* 二级子菜单标题对齐 */
.sidebar-menu .el-sub-menu .el-sub-menu__title {
  padding-left: 20px !important;
}

/* 三级子菜单标题对齐 */
.sidebar-menu .el-sub-menu .el-sub-menu .el-sub-menu__title {
  padding-left: 20px !important;
}

/* 分类标题样式 */
.category-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.category-container {
  position: relative;
  min-height: 100px;
  padding: 10px 0;
  width: 100%;
}

/* 确保分类容器在没有内容时也能接收右键点击 */
.category-container::before {
  content: '';
  display: block;
  min-height: 50px;
  width: 100%;
}

.record-date {
  font-size: 12px;
  color: #909399;
  margin-left: 10px;
}

.record-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.record-item .el-button {
  margin-left: 10px;
}

.app-main {
  flex: 1;
  background: #f5f7fa;
  padding: 20px;
  overflow: auto;
}

@media (max-width: 768px) {
  .app-sidebar {
    width: 64px;
  }
  
  .sidebar-menu .el-menu-item span,
  .sidebar-menu .el-sub-menu__title span {
    display: none;
  }
  
  .app-main {
    padding: 10px;
  }
}
</style>
