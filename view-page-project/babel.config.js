module.exports = {
    presets: [
        [
            "@vue/cli-plugin-babel/preset",
            {
                useBuiltIns: "usage"
            }
        ]
    ],
    plugins: [
        [
            "import",
            {
                libraryName: "ant-design-vue",
                libraryDirectory: "es",
                style: "css"
            }
        ]
    ]
};
