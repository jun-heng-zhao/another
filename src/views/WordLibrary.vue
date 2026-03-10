<template>
  <PageLayout title="词库管理" toolbar>
    <template #toolbar>
      <el-button type="primary" @click="showAddCategory = true">
        <el-icon><Plus /></el-icon> 新增分类
      </el-button>
    </template>

    <el-row :gutter="20">
      <el-col :span="8" v-for="category in wordLibraryStore.categories" :key="category.categoryId">
        <el-card class="category-card" shadow="hover">
          <template #header>
            <div class="category-header">
              <div v-if="editingCategory !== category.categoryId" class="category-title">
                <span>{{ category.categoryName }}</span>
                <el-button-group>
                  <el-button link type="primary" @click="startEditCategory(category)">
                    <el-icon><Edit /></el-icon>
                  </el-button>
                  <el-popconfirm
                    title="确定删除此分类吗？分类下的所有内容也会被删除。"
                    @confirm="deleteCategory(category.categoryId)"
                  >
                    <template #reference>
                      <el-button link type="danger">
                        <el-icon><Delete /></el-icon>
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
              </div>
              <div v-else class="category-edit">
                <el-input
                  v-model="editCategoryName"
                  size="small"
                  @keyup.enter="confirmEditCategory(category.categoryId)"
                />
                <el-button-group>
                  <el-button link type="success" @click="confirmEditCategory(category.categoryId)">
                    <el-icon><Check /></el-icon>
                  </el-button>
                  <el-button link type="info" @click="cancelEditCategory">
                    <el-icon><Close /></el-icon>
                  </el-button>
                </el-button-group>
              </div>
            </div>
          </template>

          <div class="items-list">
            <el-tag
              v-for="item in category.items"
              :key="item.itemId"
              closable
              class="item-tag"
              @close="deleteItem(category.categoryId, item.itemId)"
            >
              {{ item.itemName }}
            </el-tag>

            <div v-if="addingItemCategory === category.categoryId" class="add-item-input">
              <el-input
                v-model="newItemName"
                size="small"
                placeholder="输入内容"
                @keyup.enter="confirmAddItem(category.categoryId)"
              />
              <el-button-group>
                <el-button link type="success" @click="confirmAddItem(category.categoryId)">
                  <el-icon><Check /></el-icon>
                </el-button>
                <el-button link type="info" @click="cancelAddItem">
                  <el-icon><Close /></el-icon>
                </el-button>
              </el-button-group>
            </div>

            <el-button
              v-else
              link
              type="primary"
              size="small"
              @click="startAddItem(category.categoryId)"
            >
              <el-icon><Plus /></el-icon> 添加内容
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 添加分类对话框 -->
    <el-dialog
      v-model="showAddCategory"
      title="新增分类"
      width="400px"
    >
      <el-form :model="newCategoryForm" label-position="top">
        <el-form-item label="分类名称" required>
          <el-input v-model="newCategoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddCategory = false">取消</el-button>
        <el-button type="primary" @click="confirmAddCategory" :loading="addingCategory">
          确定
        </el-button>
      </template>
    </el-dialog>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useWordLibraryStore } from '@/stores/wordLibrary'
import PageLayout from '@/components/PageLayout.vue'
import type { WordCategory } from '@/types'
import { Plus, Edit, Delete, Check, Close } from '@element-plus/icons-vue'

const router = useRouter()
const wordLibraryStore = useWordLibraryStore()

onMounted(async () => {
  await wordLibraryStore.loadWordLibrary()
})

const showAddCategory = ref(false)
const addingCategory = ref(false)
const editingCategory = ref('')
const editCategoryName = ref('')
const addingItemCategory = ref('')
const newItemName = ref('')

const newCategoryForm = reactive({
  name: ''
})

const confirmAddCategory = async () => {
  if (!newCategoryForm.name.trim()) {
    ElMessage.warning('请输入分类名称')
    return
  }

  addingCategory.value = true
  try {
    const success = await wordLibraryStore.addCategory(newCategoryForm.name.trim())
    if (success) {
      ElMessage.success('分类添加成功')
      showAddCategory.value = false
      newCategoryForm.name = ''
    } else {
      ElMessage.warning('分类已存在或添加失败')
    }
  } catch (error) {
    ElMessage.error('添加分类时出错')
  } finally {
    addingCategory.value = false
  }
}

const startEditCategory = (category: WordCategory) => {
  editingCategory.value = category.categoryId
  editCategoryName.value = category.categoryName
}

const confirmEditCategory = async (categoryId: string) => {
  if (!editCategoryName.value.trim()) {
    ElMessage.warning('分类名称不能为空')
    return
  }

  try {
    const success = await wordLibraryStore.updateCategoryName(categoryId, editCategoryName.value.trim())
    if (success) {
      ElMessage.success('分类名称修改成功')
      editingCategory.value = ''
      editCategoryName.value = ''
    } else {
      ElMessage.error('修改失败')
    }
  } catch (error) {
    ElMessage.error('修改分类名称时出错')
  }
}

const cancelEditCategory = () => {
  editingCategory.value = ''
  editCategoryName.value = ''
}

const deleteCategory = async (categoryId: string) => {
  try {
    const success = await wordLibraryStore.deleteCategory(categoryId)
    if (success) {
      ElMessage.success('分类删除成功')
    } else {
      ElMessage.error('删除失败')
    }
  } catch (error) {
    ElMessage.error('删除分类时出错')
  }
}

const startAddItem = (categoryId: string) => {
  addingItemCategory.value = categoryId
  newItemName.value = ''
}

const confirmAddItem = async (categoryId: string) => {
  if (!newItemName.value.trim()) {
    ElMessage.warning('请输入内容')
    return
  }

  try {
    const success = await wordLibraryStore.addItem(categoryId, newItemName.value.trim())
    if (success) {
      ElMessage.success('内容添加成功')
      addingItemCategory.value = ''
      newItemName.value = ''
    } else {
      ElMessage.warning('内容已存在或添加失败')
    }
  } catch (error) {
    ElMessage.error('添加内容时出错')
  }
}

const cancelAddItem = () => {
  addingItemCategory.value = ''
  newItemName.value = ''
}

const deleteItem = async (categoryId: string, itemId: string) => {
  try {
    const success = await wordLibraryStore.deleteItem(categoryId, itemId)
    if (success) {
      ElMessage.success('内容删除成功')
    } else {
      ElMessage.error('删除失败')
    }
  } catch (error) {
    ElMessage.error('删除内容时出错')
  }
}

const goBack = () => {
  router.back()
}
</script>

<style scoped>
.word-library {
  padding: 20px;
}

.toolbar {
  margin: 20px 0;
}

.category-card {
  margin-bottom: 20px;
}

.category-header {
  display: flex;
  align-items: center;
}

.category-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  font-weight: bold;
}

.category-edit {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.category-edit .el-input {
  flex: 1;
}

.items-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.item-tag {
  margin: 0;
}

.add-item-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

.add-item-input .el-input {
  width: 120px;
}
</style>
