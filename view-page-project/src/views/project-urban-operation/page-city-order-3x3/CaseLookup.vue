<template>
  <dialog
    ref="dialog"
    class="order-case-dialog"
    aria-labelledby="order-dialog-title"
    @cancel.prevent="back"
    @click.self="back"
    @close="$emit('closed')"
  >
    <header>
      <div>
        <small>城管秩序 · 演示明细</small>
        <h2 id="order-dialog-title">{{ selected ? '案件详情' : '案件反查列表' }}</h2>
      </div>
      <button :aria-label="selected && !record ? '关闭详情，返回列表' : '关闭弹窗'" @click="back">×</button>
    </header>
    <main v-if="selected">
      <h3>{{ selected.type }}</h3>
      <p class="case-meta">样例编号 · {{ selected.id }}</p>
      <dl>
        <template v-for="[key, label] in fields"
          ><dt :key="key">{{ label }}</dt>
          <dd :key="key + '-value'">{{ selected[key] }}</dd></template
        >
      </dl>
    </main>
    <main v-else>
      <p class="case-meta">筛选条件：{{ filter.caption }} ·　匹配 {{ rows.length }} 条样例</p>
      <p class="case-note">仅展示清单提供的案件样例，不代表全部汇总案件。</p>
      <ul v-if="rows.length">
        <li v-for="row in rows" :key="row.id">
          <button class="case-result" @click="select(row)">
            <b>{{ row.type }}</b
            ><time>{{ row.time }}</time
            ><span>{{ row.source }} · {{ row.address }}</span
            ><span class="detail-link">查看详情 ›</span>
          </button>
        </li>
      </ul>
      <p v-else class="no-results">该条件下暂无可核实的演示明细。</p>
    </main>
    <footer>
      <button ref="back" @click="back">{{ selected && !record ? '返回筛选列表' : '关闭' }}</button>
    </footer>
  </dialog>
</template>
<script>
import { filterCases } from './data';
export default {
  props: { filter: { type: Object, required: true }, record: { type: Object, default: null } },
  data() {
    return {
      selected: this.record,
      fields: [
        ['date', '样例日期'],
        ['time', '上报时间'],
        ['source', '案件来源'],
        ['region', '所属区域'],
        ['address', '案件地址'],
        ['description', '案件描述']
      ]
    };
  },
  computed: {
    rows() {
      return filterCases(this.filter.field, this.filter.value);
    }
  },
  mounted() {
    this.$refs.dialog.showModal();
  },
  methods: {
    select(row) {
      this.selected = row;
      this.$nextTick(() => this.$refs.back.focus());
    },
    back() {
      if (!this.selected || this.record) return this.close();
      const index = this.rows.indexOf(this.selected);
      this.selected = null;
      this.$nextTick(() => {
        const button = this.$el.querySelectorAll('.case-result')[index];
        if (button) button.focus();
      });
    },
    close() {
      this.$refs.dialog.close();
    }
  }
};
</script>
<style scoped>
.order-case-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(610px, 94vw);
  max-height: 86vh;
  overflow: auto;
  padding: 0;
  color: #e9faff;
  background: linear-gradient(140deg, #12395b, #061c33 75%);
  border: 1px solid #369fb8;
  border-radius: 7px;
  box-shadow: 0 0 32px #009ac75c;
  font: 15px/1.55 'Microsoft YaHei', sans-serif;
}
.order-case-dialog::backdrop {
  background: #010c1cc9;
}
header,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 22px;
  background: #103754;
  border-bottom: 1px solid #2a6386;
}
header small,
.case-meta,
dt {
  color: #9dd7eb;
}
h2,
h3,
p {
  margin: 0;
  color: inherit;
}
h2 {
  font-size: 21px;
}
header button {
  font-size: 24px;
  line-height: 1;
}
button {
  cursor: pointer;
  color: inherit;
  background: #164767;
  border: 1px solid #39819b;
  border-radius: 4px;
  padding: 5px 13px;
}
button:hover,
button:focus-visible {
  border-color: #68e5ff;
  background: #1d5276;
}
main {
  padding: 20px 22px;
}
.case-note,
.no-results {
  color: #a4bbce;
  margin: 8px 0;
}
.no-results {
  padding: 35px;
  text-align: center;
}
ul {
  list-style: none;
  padding: 0;
  margin: 16px 0 0;
}
li + li {
  margin-top: 8px;
}
.case-result {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr auto;
  text-align: left;
  gap: 4px;
  padding: 10px 14px;
}
.case-result span,
.case-result time {
  font-size: 13px;
}
.detail-link {
  color: #7deaff;
}
dl {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 12px;
  margin-bottom: 0;
}
dd {
  margin: 0;
}
footer {
  justify-content: flex-end;
  border-top: 1px solid #2a6386;
  border-bottom: 0;
}
</style>
