package cn.xrshopping.fittingroom

import com.pico.spatial.ui.design.PicoTheme
import com.pico.spatial.ui.foundation.dsl.DefaultWindowContainer
import com.pico.spatial.ui.foundation.dsl.SpatialAppScope
import cn.xrshopping.fittingroom.content.HomePage
import androidx.compose.ui.unit.dp
import com.pico.spatial.ui.foundation.dsl.Form
import com.pico.spatial.ui.foundation.dsl.WindowContainer
import com.pico.spatial.ui.foundation.dsl.WindowContainerSize
import cn.xrshopping.fittingroom.content.Catalog
import cn.xrshopping.fittingroom.content.CATALOG_ID

fun mainApp(scope: SpatialAppScope) =
    with(scope) {
        DefaultWindowContainer {
            PicoTheme {
                HomePage()
            }
        }
        WindowContainer(
            id = CATALOG_ID,
            form = Form.Planar,
            defaultSize = WindowContainerSize(width = 530.dp, height = 710.dp),
            enableMaterialBackground = true
        ) {
            PicoTheme { Catalog() }
        }
    }
