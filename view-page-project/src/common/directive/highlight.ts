import { ObjectDirective } from "vue";
import hljs from "highlight.js";
import "highlight.js/styles/vs2015.css";

const highlight: ObjectDirective = {
    inserted: () => {
        dealHightLight();
    },
    componentUpdated: () => {
        dealHightLight();
    }
};

function dealHightLight() {
    hljs.highlightAll();
}

export default highlight;
