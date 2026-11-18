import { getReducedConfiguration } from "@/common/utils/function";
import { getHoverEffectBinding, HoverEffectBinding } from "@/common/utils/hover-effect";

export function getComponentHoverBinding(configStyle: any): HoverEffectBinding {
    return getHoverEffectBinding(getReducedConfiguration(configStyle)?.componentHover);
}
