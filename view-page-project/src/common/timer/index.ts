import Timer from "./timer";
let installed = false;

export default function(Vue: any) {
    if (installed) return;
    installed = true;
    Object.defineProperties(Vue.prototype, {
        $timer: {
            get: function() {
                return Timer;
            }
        }
    });
}
