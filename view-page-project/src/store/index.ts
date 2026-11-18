import Vue from "vue";
import Vuex from "vuex";
import ai from "./modules/ai";

Vue.use(Vuex);

const store = new Vuex.Store({
    // 全局状态
    state: {
        isLoading: false,
        error: null,
        content: 123
    },

    // 同步修改状态的方法
    mutations: {
        SET_LOADING(state, isLoading) {
            state.isLoading = isLoading;
        },
        SET_ERROR(state, error) {
            state.error = error;
        },
        CLEAR_ERROR(state) {
            state.error = null;
        }
    },

    // 异步操作和业务逻辑
    actions: {
        clearError({ commit }) {
            commit("CLEAR_ERROR");
        },
        handleError({ commit }, error) {
            commit("SET_ERROR", error.message || "An error occurred");
            setTimeout(() => {
                commit("CLEAR_ERROR");
            }, 5000);
        }
    },

    // 计算属性
    getters: {
        isLoading: state => state.isLoading,
        error: state => state.error,
        hasError: state => state.error !== null
    },

    // 模块化
    modules: {
        ai
        // products
    }
});

export default store;
