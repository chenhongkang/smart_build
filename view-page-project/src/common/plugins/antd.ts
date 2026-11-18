import Vue from "vue";

import {
    Spin,
    Tooltip,
    Popover,
    Input,
    Select,
    Slider,
    DatePicker,
    Checkbox,
    Row,
    Col,
    InputNumber,
    Button,
    Modal,
    FormModel,
    Drawer,
    Radio,
    ConfigProvider,
    Popconfirm,
    Empty,
    message,
    Pagination,
    Tree,
    Upload,
    Switch,
    Cascader,
    Table,
    Menu,
    Tabs,
    AutoComplete,
    Collapse,
    Alert,
    Calendar,
    Progress,
    Dropdown,
    Tag
} from "ant-design-vue";

Vue.use(Spin);
Vue.use(Tooltip);
Vue.use(Popover);
Vue.use(Input);
Vue.use(Select);
Vue.use(Slider);
Vue.use(DatePicker);
Vue.use(Checkbox);
Vue.use(Row);
Vue.use(Col);
Vue.use(InputNumber);
Vue.use(Button);
Vue.use(Modal);
Vue.use(FormModel);
Vue.use(Drawer);
Vue.use(Radio);
Vue.use(ConfigProvider);
Vue.use(Popconfirm);
Vue.use(Empty);
Vue.use(Pagination);
Vue.use(Tree);
Vue.use(Upload);
Vue.use(Switch);
Vue.use(Cascader);
Vue.use(Table);
Vue.use(Menu);
Vue.use(Tabs);
Vue.use(AutoComplete);
Vue.use(Collapse);
Vue.use(Alert);
Vue.use(Calendar);
Vue.use(Progress);
Vue.use(Dropdown);
Vue.use(Tag);

Vue.prototype.$message = message;
Vue.prototype.$confirm = Modal.confirm;
