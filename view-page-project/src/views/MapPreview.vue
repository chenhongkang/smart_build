<template>
    <section class="map-preview">
        <form @submit.prevent="preview">
            <label for="scene-id">玄奘场景 ID</label>
            <input id="scene-id" v-model.trim="input" placeholder="请输入场景 UID" required />
            <button type="submit" :disabled="!input">预览底图</button>
        </form>
        <iframe v-if="frameUrl" :key="revision" :src="frameUrl" title="玄奘场景预览" referrerpolicy="no-referrer"></iframe>
    </section>
</template>

<script lang="ts">
import Vue from "vue";

export default Vue.extend({
    data() {
        return { input: "", frameUrl: "", revision: 0 };
    },
    methods: {
        preview() {
            const uid = this.input.trim();
            if (!uid) return;
            this.frameUrl = `${process.env.BASE_URL || "/"}scene-preview/index.html#${encodeURIComponent(uid)}`;
            this.revision++;
        }
    }
});
</script>

<style scoped>
.map-preview { height: 100vh; display: flex; flex-direction: column; background: #f5f7fa; color: #182638; }
form { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; background: white; }
input, button { padding: 6px 10px; }
iframe { width: 100%; flex: 1; min-height: 0; border: 0; }
</style>
