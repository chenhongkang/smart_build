<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <section class="screen-panel" :aria-label="title">
    <header class="panel-head">
      <h2>{{ title }}</h2>
      <slot name="tools" />
    </header>
    <div class="panel-body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.screen-panel {
  position: relative;
  width: 460px;
  height: 310px;
  background: url('./../assets/panel.png') center / 100% 100% no-repeat;
  overflow: hidden;
}
.panel-head {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  padding: 0 12px 0 44px;
}
.panel-head h2 {
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  line-height: 32px;
  text-shadow: 0 2px 4px #001c34;
}
.panel-body {
  position: absolute;
  inset: 46px 14px 12px;
  overflow: hidden;
}
</style>
