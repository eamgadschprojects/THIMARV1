package com.example.thimarv1.ui.screens

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.thimarv1.ui.components.*
import com.example.thimarv1.ui.theme.*

@Composable
fun OnboardingScreen(onDone: () -> Unit) {
    var slide by remember { mutableIntStateOf(0) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(BgColor)
            .statusBarsPadding()
    ) {
        // Breathing gradient blobs
        val alpha1 by rememberInfiniteTransition(label = "blob1").animateFloat(
            initialValue = 0.55f, targetValue = 1f, animationSpec = infiniteRepeatable(
                tween(7000, easing = FastOutSlowInEasing), RepeatMode.Reverse
            ), label = "a1"
        )
        Box(modifier = Modifier
            .size(460.dp)
            .offset(x = (-120).dp, y = (-80).dp)
            .background(
                brush = androidx.compose.ui.graphics.Brush.radialGradient(
                    listOf(GreenColor.copy(alpha = 0.22f * alpha1), Color.Transparent)
                ),
                shape = CircleShape,
            )
        )

        // Skip button
        if (slide < 2) {
            TextButton(
                onClick = onDone,
                modifier = Modifier.align(Alignment.TopEnd).padding(top = 6.dp, end = 8.dp)
            ) {
                Text("Skip", color = Text2Color, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }

        // Slide content
        AnimatedContent(
            targetState = slide,
            transitionSpec = {
                (slideInHorizontally { it / 3 } + fadeIn()) togetherWith
                (slideOutHorizontally { -it / 3 } + fadeOut())
            },
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .padding(horizontal = 28.dp)
                .fillMaxHeight(0.85f),
            label = "slide",
        ) { s ->
            when (s) {
                0 -> Slide0()
                1 -> Slide1()
                2 -> Slide2(onDone)
            }
        }

        // Footer: dots + next button
        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 28.dp, vertical = 36.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            OnboardingDots(n = 3, active = slide) { slide = it }
            if (slide < 2) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .background(GreenColor, CircleShape)
                        .clip(CircleShape)
                        .clickable { slide++ },
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = "Next",
                        tint = DarkLeafGreen, modifier = Modifier.size(22.dp))
                }
            } else {
                Spacer(Modifier.size(48.dp))
            }
        }
    }
}

@Composable
private fun Slide0() {
    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        val pulse by rememberInfiniteTransition(label = "pulse").animateFloat(
            initialValue = 0.85f, targetValue = 1.4f,
            animationSpec = infiniteRepeatable(tween(2600, easing = FastOutSlowInEasing), RepeatMode.Restart),
            label = "p",
        )
        Box(contentAlignment = Alignment.Center) {
            Box(
                modifier = Modifier
                    .size(92.dp * pulse)
                    .background(Color.Transparent, CircleShape)
                    .border(1.dp, GreenColor.copy(alpha = (1f - (pulse - 0.85f) / 0.55f).coerceIn(0f, 0.3f)), CircleShape)
            )
            Logo(size = 92.dp)
        }
        Spacer(Modifier.height(24.dp))
        Text("Thimar", color = TextColor, fontSize = 34.sp, fontWeight = FontWeight.Bold,
            letterSpacing = (-0.68).sp)
        Spacer(Modifier.height(8.dp))
        Text("Farming for the future.", color = GreenColor, fontSize = 15.sp,
            fontWeight = FontWeight.Medium, letterSpacing = 0.6.sp)
    }
}

private data class Feature(val icon: ImageVector, val tint: Color, val bg: Color, val title: String, val sub: String)

@Composable
private fun Slide1() {
    val features = listOf(
        Feature(Icons.Filled.Thermostat, GreenColor, Green12, "Real-time monitoring", "pH, TDS and water level, live from your reservoir."),
        Feature(Icons.Filled.Settings, BlueColor, Blue12, "Auto-correction pumps", "Peristaltic pumps dose and refill without you lifting a finger."),
        Feature(Icons.Filled.AutoAwesome, AmberColor, Amber12, "AI-powered insights", "ThimarBot explains every event in plain language."),
    )
    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Your grow,\non autopilot.", color = TextColor, fontSize = 28.sp,
            fontWeight = FontWeight.Bold, letterSpacing = (-0.28).sp)
        Spacer(Modifier.height(32.dp))
        features.forEach { f ->
            Row(
                modifier = Modifier.padding(bottom = 22.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(54.dp)
                        .background(f.bg, RoundedCornerShape(16.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(f.icon, contentDescription = null, tint = f.tint, modifier = Modifier.size(26.dp))
                }
                Column {
                    Text(f.title, color = TextColor, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Text(f.sub, color = Text2Color, fontSize = 13.sp, lineHeight = 18.sp)
                }
            }
        }
    }
}

@Composable
private fun Slide2(onDone: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        PlantIllustration()
        Spacer(Modifier.height(28.dp))
        Text("Ready when you are", color = TextColor, fontSize = 22.sp,
            fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Text(
            "Connect your ESP32 system and let Thimar keep the balance.",
            color = Text2Color, fontSize = 13.sp, textAlign = TextAlign.Center,
            lineHeight = 19.sp, modifier = Modifier.widthIn(max = 250.dp),
        )
        Spacer(Modifier.height(32.dp))
        AppButton("Let's get started", onClick = onDone)
    }
}

@Composable
private fun OnboardingDots(n: Int, active: Int, onDot: (Int) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        repeat(n) { i ->
            val width by animateDpAsState(if (i == active) 22.dp else 7.dp, label = "dot_w")
            Box(
                modifier = Modifier
                    .height(7.dp)
                    .width(width)
                    .background(
                        if (i == active) GreenColor else BorderColor,
                        RoundedCornerShape(4.dp),
                    )
                    .clip(RoundedCornerShape(4.dp))
                    .clickable { onDot(i) }
            )
        }
    }
}
