const path = require("path");
const webpack = require("webpack");
const devMode = process.env.NODE_ENV === "development";
const resolve = dir => path.join(__dirname, dir);
const { BundleAnalyzerPlugin } = require("webpack-bundle-analyzer");
const { ensurePackageManifest } = require("./scripts/package-manifest");

const projectNameIndex = process.argv.indexOf("--projectName");
const projectName = ~projectNameIndex ? process.argv[projectNameIndex + 1] : "";
const publicPathIndex = process.argv.indexOf("--publicPath");
const cliPublicPath = publicPathIndex > -1 ? process.argv[publicPathIndex + 1] : "";
const normalizePublicPath = value => {
    if (!value) return "/wukongview/";
    return `${value}`.trim();
};

module.exports = {
    publicPath: devMode ? "/" : normalizePublicPath(cliPublicPath),
    outputDir: "../dist/wukongview",
    assetsDir: "static",
    runtimeCompiler: true,
    lintOnSave: false,
    productionSourceMap: false,
    chainWebpack: config => {
        config.module
            .rule("html")
            .test(/\.html$/)
            .exclude.add(/public/)
            .end()
            .use("vue-template-loader")
            .loader("vue-template-loader")
            .options({
                hmr: false,
                compiler: require("vue-template-babel-compiler")
            });

        config.resolve.alias.set("@", resolve("src"));
        config.plugins.delete("preload");
        config.plugins.delete("prefetch");

        // 修改插件配置
        config.plugin("html").tap(args => {
            return args.map(item => {
                item.envDev = devMode;
                item.projectName = projectName;
                item.time = new Date().toLocaleString();
                item.title = "悟空";
                item.minify = {
                    removeComments: true,
                    collapseWhitespace: false,
                    removeAttributeQuotes: false
                };
                return item;
            });
        });

        config.optimization.splitChunks({
            chunks: "all",
            maxInitialRequests: Infinity,
            maxAsyncRequests: Infinity,
            minSize: 500000,
            automaticNameDelimiter: "-",
            cacheGroups: {
                libs: {
                    test: /[\\/]node_modules[\\/]/,
                    name(module) {
                        const packageName = module.context.match(/[\\/]node_modules[\\/](.*?)([\\/]|$)/g)[1].match(/[\\/]node_modules[\\/](.*?)([\\/]|$)/)[1];
                        return `chunk.${packageName.replace("@", "")}`;
                    },
                    priority: 10
                },
                echarts: {
                    test: /[\\/]node_modules[\\/]echarts/,
                    name: "chunk-echarts",
                    priority: 20,
                    reuseExistingChunk: true
                }
            }
        });
    },
    configureWebpack: config => {
        // 仅在清单缺失时扫描组件目录，清单由 Vue CLI 作为 public 静态资源发布。
        ensurePackageManifest(resolve("public/packages"));
        config.plugins = [
            ...config.plugins,
            // Keep only zh-cn locale in moment context to avoid bundling all locales.
            new webpack.ContextReplacementPlugin(/moment[/\\]locale$/, /zh-cn/)
        ];

        // config.plugins = [...config.plugins, new BundleAnalyzerPlugin()];
    },
    css: {
        extract: !devMode,
        sourceMap: false,
        loaderOptions: {
            sass: {
                prependData: `
                    @import '@/assets/styles/common/_mixin.scss';
                    @import '@/assets/styles/common/wukong.scss';
                `
            }
        }
    },
    devServer: {
        host: "0.0.0.0",
        port: 8000,
        open: "http://127.0.0.1:8000",
        hot: true,
        historyApiFallback: true,
        proxy: {
            "/api": {
                target: "http://127.0.0.1:5000",
                changeOrigin: true
            },
            "/dev/": {
                target: "http://10.250.1.250:8042/wukong-backend/",
                changeOrigin: true,
                pathRewrite: {
                    "^/dev": ""
                }
            },
            "/wukong/": {
                target: "http://47.93.253.199:8042/wukong-backend/",
                changeOrigin: true,
                pathRewrite: {
                    "^/wukong": ""
                }
            },
            "^/xuanzang/": {
                target: "http://47.94.232.253:8080/",
                changeOrigin: true
            },
            "/xuanzang-api": {
                target: "http://47.94.232.253:8080/",
                changeOrigin: true
            }
        }
    },
    transpileDependencies: ["@ricky0123/vad-web"]
};
