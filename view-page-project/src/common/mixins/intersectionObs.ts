import { Vue, Component } from "vue-property-decorator";
@Component
export default class IntersectionObs extends Vue {
    intersectionObserver!: IntersectionObserver;

    mounted() {
        this.observerIntersection();
    }

    beforeDestroy() {
        this.intersectionObserver.disconnect();
    }

    observerIntersection() {
        this.intersectionObserver = new IntersectionObserver(this.observerCallback, { threshold: [0.25, 0.5, 0.75, 1] });
        this.intersectionObserver.observe(this.$el);
    }

    // 监听回调，混入组件需要复写该函数
    observerCallback(entries: IntersectionObserverEntry[], observer: IntersectionObserver) {
        //
    }
}
