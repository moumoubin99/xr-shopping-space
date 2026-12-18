package cn.xrshopping.fittingroom.platform

import android.app.Application
import com.pico.spatial.ui.foundation.dsl.launch
import cn.xrshopping.fittingroom.mainApp

class SpatialApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        launch(::mainApp)
    }
}
