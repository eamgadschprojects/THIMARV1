package com.example.thimarv1

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.thimarv1.data.AppPhase
import com.example.thimarv1.data.AppTab
import com.example.thimarv1.ui.screens.*
import com.example.thimarv1.ui.theme.*

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            THIMARV1Theme {
                HydroSenseApp()
            }
        }
    }
}

@Composable
private fun HydroSenseApp() {
    var phase         by remember { mutableStateOf(AppPhase.ONBOARDING) }
    var tab           by remember { mutableStateOf(AppTab.HOME) }
    var selectedPlant by remember { mutableStateOf("") }

    Box(modifier = Modifier.fillMaxSize().background(BgColor)) {
        when (phase) {
            AppPhase.ONBOARDING      -> OnboardingScreen(onDone = { phase = AppPhase.LOGIN })
            AppPhase.LOGIN           -> LoginScreen(onLogin = { phase = AppPhase.PLANT_SELECTION })
            AppPhase.PLANT_SELECTION -> PlantSelectionScreen(onPlantSelected = {
                selectedPlant = it
                phase = AppPhase.APP
            })
            AppPhase.APP             -> AppShell(tab = tab, onTabChange = { tab = it }, selectedPlant = selectedPlant)
        }
    }
}

@Composable
private fun AppShell(tab: AppTab, onTabChange: (AppTab) -> Unit, selectedPlant: String) {
    Column(modifier = Modifier.fillMaxSize().statusBarsPadding()) {
        Box(modifier = Modifier.weight(1f)) {
            when (tab) {
                AppTab.HOME       -> DashboardScreen(selectedPlant = selectedPlant)
                AppTab.ANALYZER   -> AnalyzerScreen()
                AppTab.THRESHOLDS -> ThresholdsScreen()
                AppTab.SENSORS    -> SensorsScreen()
                AppTab.CHAT       -> ChatScreen(selectedPlant = selectedPlant)
            }
        }
        BottomTabBar(active = tab, onChange = onTabChange)
    }
}

private data class TabItem(val tab: AppTab, val icon: ImageVector, val label: String)

private val TABS = listOf(
    TabItem(AppTab.HOME,       Icons.Filled.Home,         "Home"),
    TabItem(AppTab.ANALYZER,   Icons.Filled.BarChart,     "Analyzer"),
    TabItem(AppTab.THRESHOLDS, Icons.Filled.Eco,          "Thresholds"),
    TabItem(AppTab.SENSORS,    Icons.Filled.Sensors,      "Sensors"),
    TabItem(AppTab.CHAT,       Icons.AutoMirrored.Filled.Chat, "Chat"),
)

@Composable
private fun BottomTabBar(active: AppTab, onChange: (AppTab) -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(SurfaceColor)
            .border(width = 1.dp, color = BorderColor,
                shape = RoundedCornerShape(topStart = 0.dp, topEnd = 0.dp))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 6.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            TABS.forEach { item ->
                TabButton(item, item.tab == active) { onChange(item.tab) }
            }
        }
        // Home indicator
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(bottom = 4.dp),
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier = Modifier
                    .width(108.dp)
                    .height(4.dp)
                    .background(TextColor.copy(alpha = 0.35f), RoundedCornerShape(2.dp))
            )
        }
    }
}

@Composable
private fun TabButton(item: TabItem, active: Boolean, onClick: () -> Unit) {
    val iconColor by animateColorAsState(
        if (active) GreenColor else Text2Color, label = "tab_color"
    )
    val labelColor by animateColorAsState(
        if (active) GreenColor else Text2Color, label = "tab_label"
    )
    Column(
        modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Icon(
            item.icon,
            contentDescription = item.label,
            tint     = iconColor,
            modifier = Modifier.size(22.dp),
        )
        Text(
            item.label,
            color      = labelColor,
            fontSize   = 10.sp,
            fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
        )
    }
}
