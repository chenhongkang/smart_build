export type DownstreamFirstRequestMode = "firstTouch" | "noFirstTouch";

export function resolveDownstreamFirstRequestMode(interaction: any): DownstreamFirstRequestMode {
    const mode = interaction?.downstreamFirstRequestNew;
    if (mode === "firstTouch" || mode === "noFirstTouch") return mode;
    return interaction?.extendsSettting?.downstreamFirstRequest === false ? "noFirstTouch" : "firstTouch";
}

export function isDownstreamFirstRequestEnabled(interaction: any): boolean {
    return resolveDownstreamFirstRequestMode(interaction) === "firstTouch";
}

export function normalizeDownstreamFirstRequest(interaction: any): any {
    const mode = resolveDownstreamFirstRequestMode(interaction);
    return {
        ...interaction,
        downstreamFirstRequestNew: mode,
        extendsSettting: {
            ...interaction?.extendsSettting,
            downstreamFirstRequest: mode === "firstTouch"
        }
    };
}
