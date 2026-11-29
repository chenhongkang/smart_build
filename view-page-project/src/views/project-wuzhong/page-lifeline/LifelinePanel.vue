<template>
  <section class="lifeline-panel" :aria-label="title">
    <header>
      <h2>{{ title }}</h2>
      <slot name="tools" />
    </header>
    <slot />
  </section>
</template>
<script>
export default { name: 'LifelinePanel', props: { title: { type: String, required: true } } };
</script>
<style scoped>
.lifeline-panel {
  position: relative;
  width: 460px;
  height: 310px;
  background: url('./assets/panel.png') center / 100% 100% no-repeat;
}
.lifeline-panel > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  padding: 0 10px 0 44px;
}
h2 {
  margin: 0;
  color: white;
  font-size: 22px;
  font-weight: 700;
  line-height: 32px;
  text-shadow: 0 2px 4px #001c34;
}
</style>
