const path = require('path');

module.exports = {
    publicPath: './',
    productionSourceMap: false,
    parallel: false,
    lintOnSave: false,
    filenameHashing: false,
    chainWebpack(config) {
        config.module.rule('html').test(/\.html$/).use('vue-template-loader')
            .loader('vue-template-loader')
            .options({ compiler: require('vue-template-babel-compiler'), hmr: false });
        config.resolve.alias.set('@', path.join(__dirname, 'src'));
        config.plugins.delete('fork-ts-checker');
        config.module.rules.delete('eslint');
        config.plugins.delete('preload');
        config.plugins.delete('prefetch');
    },
    configureWebpack(config) {
        config.plugins = config.plugins.filter(plugin => plugin.options?.filename !== 'demo.html');
        config.externals = {
            vue: 'Vue',
            'vue-property-decorator': 'VuePropertyDecorator',
            'vue-class-component': 'VueClassComponent',
            'lodash-es': 'LodashEs',
        };
        config.output = { ...config.output, libraryExport: 'default' };
        config.performance = { hints: false };
    },
    css: {
        extract: false,
        sourceMap: false,
        loaderOptions: {
            sass: { prependData: "@import '@/assets/styles/common/_mixin.scss';" },
        },
    },
};
