package cn.xrshopping.fittingroom.content

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.net.Uri
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.pico.spatial.ui.design.Text
import com.pico.spatial.ui.platform.containers.LocalSpatialNavigator
import com.pico.spatial.ui.platform.resize.SpatialContainerUtils
import java.lang.ref.WeakReference
import kotlinx.coroutines.delay
import org.json.JSONArray

const val CATALOG_ID = "FittingCatalog"
private const val START = "https://appassets.androidplatform.net/assets/index.html"
private val ink = Color(0xFF18231E)
private val paper = Color(0xFFF8F6EC)
private val accent = Color(0xFFD4F79A)
private val tile = Color(0xFF35443B)

// The second WindowContainer shares the shop's existing renderer, never another
// 49 MB copy. Do not retain the main Activity after the shop window is closed.
private object Shop {
    var page: WeakReference<WebView>? = null
    fun pick(index: Int) {
        require(index in products.indices)
        page?.get()?.evaluateJavascript(
            """(() => {
              const s = window.shopDemo;
              if (!s || s.M.watch || s.M.xr) return;
              s.action("pick$index");
            })()""", null
        )
    }
}

@SuppressLint("SetJavaScriptEnabled")
private fun createShop(context: Context, chooseVideo: (ValueCallback<Array<Uri>>) -> Unit): WebView {
    return WebView(context).apply {
        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
        }
        setBackgroundColor(android.graphics.Color.rgb(26, 30, 26))
        webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                request.url.toString() != START

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse {
                // Use an HTTPS origin for secure-context APIs without an HTTP server.
                // Route only the prebuilt page and its app icon, never arbitrary paths.
                if (request.method == "GET") {
                    when (request.url.toString()) {
                        START -> return WebResourceResponse("text/html", "utf-8", context.assets.open("index.html"))
                        "https://appassets.androidplatform.net/assets/icon.png" ->
                            return WebResourceResponse("image/png", null, context.assets.open("icon.png"))
                    }
                }
                return WebResourceResponse("text/plain", "utf-8", 404, "Not found", emptyMap(), null)
            }
        }
        webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView, result: ValueCallback<Array<Uri>>, params: FileChooserParams
            ): Boolean {
                if (view.url != START) return false
                chooseVideo(result)
                return true
            }
        }
        loadUrl(START)
    }
}

@Composable
private fun Control(label: String, active: Boolean = false, onTap: () -> Unit) {
    Box(
        Modifier.background(if (active) accent else tile, RoundedCornerShape(30.dp))
            .clickable(onClick = onTap).padding(horizontal = 24.dp, vertical = 12.dp)
    ) {
        Text(text = label, color = if (active) ink else paper, fontSize = 20.sp)
    }
}

@Composable
fun HomePage() {
    val context = LocalContext.current
    val navigator = LocalSpatialNavigator.current
    var wide by remember { mutableStateOf(false) }
    var pending by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
    val chooser = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        pending?.onReceiveValue(uri?.takeIf { it.scheme == "content" }?.let { arrayOf(it) })
        pending = null
    }
    Column(Modifier.fillMaxSize().background(ink)) {
        Row(
            Modifier.fillMaxWidth().height(72.dp).padding(horizontal = 24.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("XR购物空间", color = paper, fontSize = 24.sp, modifier = Modifier.weight(1f))
            Control(if (wide) "还原窗口" else "放大窗口") {
                val scale = context.resources.displayMetrics.density
                val width = if (wide) 1280 else 1600
                val height = if (wide) 792 else 972
                if (SpatialContainerUtils.resizeCurrentWindowContainer(
                        context, (width * scale).toInt(), (height * scale).toInt()
                    )) wide = !wide
                else Toast.makeText(context, "请拖动窗口边缘调整大小", Toast.LENGTH_SHORT).show()
            }
            Control("独立选款窗", active = true) {
                navigator.openWindowContainer(CATALOG_ID, "catalog")
            }
        }
        AndroidView(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            onReset = null,
            onRelease = { view ->
                pending?.onReceiveValue(null)
                pending = null
                if (Shop.page?.get() === view) Shop.page = null
                view.stopLoading()
                view.webChromeClient = null
                view.destroy()
            },
            factory = { ctx ->
                createShop(ctx) { next ->
                    pending?.onReceiveValue(null)
                    pending = next
                    try {
                        chooser.launch(arrayOf("video/*"))
                    } catch (_: ActivityNotFoundException) {
                        pending = null
                        next.onReceiveValue(null)
                        Toast.makeText(ctx, "系统未提供视频选择器", Toast.LENGTH_SHORT).show()
                    }
                }.also { view ->
                    Shop.page = WeakReference(view)
                }
            }
        )
    }
}

private val products = listOf(
    "山野工装夹克" to "苔原绿   ¥699",
    "落日连帽卫衣" to "赤陶橙   ¥329",
    "水洗牛仔夹克" to "浅靛蓝   ¥549",
    "云白圆领短袖" to "米白   ¥159",
    "砂岩短款外套" to "岩沙粉   ¥629",
    "深林长款风衣" to "墨松绿   ¥859",
)

@Composable
fun Catalog() {
    val navigator = LocalSpatialNavigator.current
    var selected by remember { mutableIntStateOf(-1) }
    var ready by remember { mutableStateOf(false) }
    var count by remember { mutableIntStateOf(0) }
    var hint by remember { mutableStateOf("正在读取试衣间…") }
    LaunchedEffect(Unit) {
        while (true) {
            val page = Shop.page?.get()
            if (page == null || !page.isAttachedToWindow) {
                ready = false
                hint = "请先打开试衣间主窗口"
            } else {
                page.evaluateJavascript(
                    """(() => {
                      const s = window.shopDemo;
                      return s ? [s.M.i, s.M.bag.length, !!(s.M.xr || s.M.watch)] : null;
                    })()"""
                ) { data ->
                    if (Shop.page?.get() === page) {
                        val state = runCatching { JSONArray(data) }.getOrNull()
                        selected = state?.optInt(0, -1) ?: -1
                        count = state?.optInt(1, 0) ?: 0
                        ready = selected in products.indices && state?.optBoolean(2) == false
                        hint = when {
                            state == null -> "试衣间加载中…"
                            !ready -> "返回试衣间窗口后可选款"
                            else -> "购物袋 $count 件   ·   再选当前款查看细节"
                        }
                    }
                }
            }
            delay(650)
        }
    }
    Column(
        Modifier.fillMaxSize().background(ink).verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("选款", color = paper, fontSize = 30.sp, modifier = Modifier.weight(1f))
            Control("关闭") { navigator.closeWindowContainer() }
        }
        Text(hint, color = accent, fontSize = 18.sp)
        products.forEachIndexed { index, item ->
            val active = selected == index && ready
            Row(
                Modifier.fillMaxWidth().background(if (active) accent else tile, RoundedCornerShape(20.dp))
                    .clickable(enabled = ready) { Shop.pick(index) }.padding(20.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                val color = if (active) ink else paper
                Text(item.first, color = color, fontSize = 22.sp, modifier = Modifier.weight(1f))
                Text(item.second, color = color, fontSize = 18.sp)
            }
        }
    }
}

