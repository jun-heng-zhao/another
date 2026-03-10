<template>
  <div class="page-container">
    <!-- 页面头部 -->
    <el-page-header @back="goBack" :title="title" />
    
    <!-- 工具栏区域 -->
    <div v-if="toolbar" class="page-toolbar">
      <slot name="toolbar"></slot>
    </div>
    
    <!-- 主要内容区域 -->
    <div class="page-content">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  title: {
    type: String,
    required: true
  },
  toolbar: {
    type: Boolean,
    default: false
  }
})

const goBack = () => {
  window.history.back()
}
</script>

<style scoped>
.page-container {
  width: 100%;
  height: 100%;
  padding: 0 20px;
}

.page-toolbar {
  margin: 20px 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-content {
  width: 100%;
  min-height: 600px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-container {
    padding: 0 10px;
  }
  
  .page-toolbar {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>