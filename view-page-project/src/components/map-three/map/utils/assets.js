import { Resource } from "./mini3d";
import { FileLoader } from "three";

import pathLine1 from "../assets/resource/texture/pathLine1.png";
import pathLine2 from "../assets/resource/texture/pathLine2.png";
import pathLine3 from "../assets/resource/texture/pathLine3.png";

import side from "../assets/resource/texture/side.png";
import ocean from "../assets/resource/texture/ocean-blue-bg.png";
import rotationBorder1 from "../assets/resource/texture/rotationBorder1.png";
import rotationBorder2 from "../assets/resource/texture/rotationBorder2.png";
import chinaBlurLine from "../assets/resource/texture/chinaBlurLine.png";
import guangquan1 from "../assets/resource/texture/guangquan01.png";
import guangquan2 from "../assets/resource/texture/guangquan02.png";
import huiguang from "../assets/resource/texture/huiguang.png";
import arrow from "../assets/resource/texture/arrow.png";
import point from "../assets/resource/texture/point1.png";
import flyLineFocus from "../assets/resource/texture/guangquan01.png";
import mapFlyline from "../assets/resource/texture/flyLine2.png";

export class Assets {
    constructor(config) {
        this.config = config;
        this.init();
    }
    init() {
        this.instance = new Resource({ dracoPath: this.config.baseURL + "static/resource/draco/gltf/" });
        // 添加Fileloader
        this.instance.addLoader(FileLoader, "FileLoader");

        // 资源加载
        let assets = [
            { type: "Texture", name: "pathLine1", path: pathLine1 },
            { type: "Texture", name: "pathLine2", path: pathLine2 },
            { type: "Texture", name: "pathLine3", path: pathLine3 },

            { type: "Texture", name: "huiguang", path: huiguang },
            { type: "Texture", name: "rotationBorder1", path: rotationBorder1 },
            { type: "Texture", name: "rotationBorder2", path: rotationBorder2 },
            { type: "Texture", name: "guangquan1", path: guangquan1 },
            { type: "Texture", name: "guangquan2", path: guangquan2 },
            { type: "Texture", name: "chinaBlurLine", path: chinaBlurLine },
            { type: "Texture", name: "ocean", path: ocean },
            { type: "Texture", name: "side", path: side },
            { type: "Texture", name: "flyLineFocus", path: flyLineFocus },
            { type: "Texture", name: "mapFlyline", path: mapFlyline },
            { type: "Texture", name: "arrow", path: arrow }
        ];
        // 资源加载
        this.instance.loadAll(assets);
    }
}
