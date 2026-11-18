const MEASURE_DISTANCE_TOGGLE_EVENT = "measure-distance-tool-toggle";
const MEASURE_DISTANCE_STATE_EVENT = "measure-distance-state-change";

export function getMeasureDistanceToggleEvent(targetId: string) {
    return `${MEASURE_DISTANCE_TOGGLE_EVENT}:${targetId}`;
}

export function getMeasureDistanceStateEvent(targetId: string) {
    return `${MEASURE_DISTANCE_STATE_EVENT}:${targetId}`;
}
