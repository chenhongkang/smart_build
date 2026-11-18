import Bus from "./bus";
let installed = false;

export default function(Vue: any) {
    if (installed) return;
    installed = true;
    Object.defineProperties(Vue.prototype, {
        $bus: {
            get: function() {
                return Bus;
            }
        }
    });
}
