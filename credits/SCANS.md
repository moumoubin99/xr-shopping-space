# VR 试穿演示 · 服装扫描资产来源

三件夹克均来自创作者公开发布的实物扫描。项目通过 [Allen Institute for AI 的 Objaverse 数据集](https://huggingface.co/datasets/allenai/objaverse) 取得 GLB 副本。下列扫描信息依据创作者在 Sketchfab 原始发布页的说明，作者和许可同时参考各 GLB 文件内嵌的署名记录。扫描照片数量为作者自述，项目没有取得或逐张检查原始照片。

## 01　军绿色夹克

- **作品与作者**　[REAL Army Jacket](https://sketchfab.com/3d-models/real-army-jacket-730e9269cdb647f1898b2b87190d6b4e) · [csheffield](https://sketchfab.com/csheffield)
- **许可**　[Creative Commons 署名 4.0 国际许可协议（CC BY 4.0）](https://creativecommons.org/licenses/by/4.0/)
- **实物扫描依据**　作者说明，这件军装夹克用于测试不同的扫描方法，并明确标注采用照片扫描。作者在原始页提到 8K 纹理，项目取得的 [Objaverse 副本](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-083/730e9269cdb647f1898b2b87190d6b4e.glb) 实际包含两张 1024 × 1024 像素的贴图，分别记录颜色和金属度、粗糙度。
- **演示改动**　合并网格、焊接重合顶点，将 755,264 个三角面简化至 49,800 个，保留原有颜色与材质贴图，调整朝向、中心和比例以供试穿。领口内侧仍可见原扫描的灰色填充纹理。
- **文件**　`ready/0.glb` · 3,441,708 字节
- **SHA-256**　`bca0cd41fa07474b963c39b0eaea87c6fdc2a092a1bfcc02e2375ef7853bdd57`

## 02　浅粉色 Karen Millen 夹克

- **作品与作者**　[Karen Millen Jacket #AgisoftClothesChallenge](https://sketchfab.com/3d-models/karen-millen-jacket-agisoftclotheschallenge-689530f9cd484d3683b6b2fe917c1ad1) · [Sircher](https://sketchfab.com/Sircher)
- **许可**　[Creative Commons 署名 4.0 国际许可协议（CC BY 4.0）](https://creativecommons.org/licenses/by/4.0/)
- **实物扫描依据**　作者将夹克悬挂并用重物固定，以 372 张约 2,100 万像素的照片在 Agisoft Metashape 中重建。作者提到拍摄期间衣服轻微移动，袖子与衣领附近出现孔洞，后续做过修补。[Objaverse 副本](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-013/689530f9cd484d3683b6b2fe917c1ad1.glb) 包含一张 1024 × 1024 像素的颜色贴图。
- **演示改动**　保留扫描件主体的原有网格精度与颜色贴图，清理零散碎面，调整正面朝向、中心和比例以供试穿。成品有 49,918 个三角面。领内仍可见原衣架，袖口保留局部扫描瑕疵。
- **文件**　`ready/3.glb` · 1,991,048 字节
- **SHA-256**　`9145c8334aed6cf74dc02c770b16efff79a7a63ac5a5ee7c297a811ff8622df5`

## 03　蓝色铆钉牛仔夹克

- **作品与作者**　[#AgisoftClothesChallenge  Blue Jacket](https://sketchfab.com/3d-models/agisoftclotheschallenge-blue-jacket-a4e3b2088b2842a4b19cd8afabdd987f) · [SculptEon](https://sketchfab.com/wishingwell360)，GLB 内嵌原署名为 Leonth
- **许可**　[Creative Commons 署名 4.0 国际许可协议（CC BY 4.0）](https://creativecommons.org/licenses/by/4.0/)
- **实物扫描依据**　作者说明，扫描时共拍摄 273 张照片，其中 265 张完成对齐，随后在 Agisoft 中减面并导出。[Objaverse 副本](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-121/a4e3b2088b2842a4b19cd8afabdd987f.glb) 包含一张 1024 × 1024 像素的颜色贴图。
- **演示改动**　合并网格、焊接重合顶点、清除孤立碎片，将 1,000,000 个三角面简化至 33,986 个。重新展开 UV，在 Blender Cycles 中将原扫描颜色投射到简化模型上，烘焙为 1536 × 1536 像素贴图。该尺寸仅表示重排后的贴图分辨率，原始采集细节未增加。调整朝向、中心和比例以供试穿。原扫描人台与布料部分连在一起，领口和下摆仍能看到人台。
- **文件**　`ready/4.glb` · 2,391,376 字节
- **SHA-256**　`825bce91b7ca9f5cb2ed8447c5dc54a02a45ad932bad7e341e43febcb0cab4cc`

## 使用与复用边界

- **许可与署名**　依据 [CC BY 4.0 中文许可摘要](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)，允许分享、改编和商业使用。再发布时请保留相应作者署名、原作链接、许可链接及已有改动说明，标注后续修改，避免暗示原作者或品牌认可本演示。不得对该许可允许的使用另加法律或技术限制。商标等其他权利需另行核对。
- **试穿精度**　三件服装按各自外接框的总宽度等比例缩放到 1 个场景单位，含袖子。统一采用 +Y 向上、+Z 朝前，最低点位于 Y = 0。这个归一化尺寸仅服务于展示与试穿定位，不能用于判断衣服的实际尺码、松量、面料弹性、垂坠感或合身程度。
- **细节与交互**　服装颜色、明暗和纹理由实物扫描记录，可能含原拍摄光照、遮挡、重建误差及局部修补。演示中的缩放、形变和试穿动作由程序控制，未经过真实服装力学验证。扫描表面无法证明遮挡区域的真实结构或紧固件的机械功能。
- **校验范围**　以上散列对应预处理完成、交付演示程序使用的三个静态 GLB 文件。后续绑定、重新导出、压缩或打包都会改变文件散列。
