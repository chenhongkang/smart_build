<template>
  <div class="gas-menu" @mouseenter="hovered = true; dismissed = false" @mouseleave="hovered = false"
       @focusin="focused = true; dismissed = false" @focusout="leaveFocus">
    <button ref="trigger" class="regulator-trigger" type="button" aria-controls="gas-subtopics"
            :aria-expanded="String(open)" @mousedown.prevent @click="dismissed = false; $refs.trigger.focus()">
      <slot />
    </button>
    <div v-show="open" id="gas-subtopics" class="submenus" role="group" aria-label="燃气监管二级导航">
      <span tabindex="0" aria-current="page">运行态势</span><span tabindex="0">安全监管</span>
    </div>
  </div>
</template>
<script>
export default {
  name: 'GasMenu',
  data: () => ({ hovered: false, focused: false, dismissed: false }),
  computed: { open() { return !this.dismissed && (this.hovered || this.focused); } },
  mounted() { document.addEventListener('keydown', this.dismissOnEscape); },
  beforeDestroy() { document.removeEventListener('keydown', this.dismissOnEscape); },
  methods: {
    leaveFocus(event) { this.focused = event.currentTarget.contains(event.relatedTarget); },
    dismissOnEscape(event) {
      if (event.key !== 'Escape' || !this.open) return;
      if (this.focused) this.$refs.trigger.focus();
      this.dismissed = true;
    }
  }
};
</script>
