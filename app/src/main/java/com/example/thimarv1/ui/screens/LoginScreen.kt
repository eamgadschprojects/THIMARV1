package com.example.thimarv1.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.thimarv1.ui.components.*
import com.example.thimarv1.ui.theme.*

@Composable
fun LoginScreen(onLogin: () -> Unit) {
    var email   by remember { mutableStateOf("demo@thimar.app") }
    var password by remember { mutableStateOf("") }
    var showPw  by remember { mutableStateOf(false) }

    Box(modifier = Modifier.fillMaxSize().background(BgColor).statusBarsPadding()) {

        // Top brand section (~34% height)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .fillMaxHeight(0.34f)
                .align(Alignment.TopCenter),
            contentAlignment = Alignment.Center,
        ) {
            // Radial glow
            Box(
                modifier = Modifier
                    .size(360.dp, 240.dp)
                    .background(
                        Brush.radialGradient(listOf(GreenColor.copy(alpha = 0.16f), Color.Transparent)),
                    )
            )
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Logo(size = 62.dp)
                Text("Thimar", color = TextColor, fontSize = 28.sp,
                    fontWeight = FontWeight.Bold, letterSpacing = (-0.56).sp)
            }
        }

        // Card section
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .fillMaxHeight(0.68f)
                .background(SurfaceColor, RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .border(
                    width = 1.dp, color = BorderColor,
                    shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
                )
                .padding(horizontal = 24.dp, vertical = 30.dp),
        ) {
            Text("Welcome back", color = TextColor, fontSize = 22.sp, fontWeight = FontWeight.Bold)
            Text("Sign in to your system", color = Text2Color, fontSize = 13.sp)

            Spacer(Modifier.height(26.dp))

            AppInputField(
                value         = email,
                onValueChange = { email = it },
                placeholder   = "Email address",
                leadingIcon   = Icons.Filled.Email,
            )
            Spacer(Modifier.height(14.dp))
            AppInputField(
                value         = password,
                onValueChange = { password = it },
                placeholder   = "Password",
                leadingIcon   = Icons.Filled.Lock,
                visualTransformation = if (showPw) VisualTransformation.None else PasswordVisualTransformation(),
                trailingContent = {
                    IconButton(onClick = { showPw = !showPw }) {
                        Icon(
                            if (showPw) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                            contentDescription = "Toggle password",
                            tint = Text2Color,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                },
            )

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                TextButton(onClick = {}) {
                    Text("Forgot password?", color = GreenColor, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
            }

            Spacer(Modifier.height(8.dp))
            AppButton("Login", onClick = onLogin)

            Spacer(Modifier.weight(1f))

            // Demo credentials hint
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(BgColor, RoundedCornerShape(10.dp))
                    .border(1.dp, BorderColor, RoundedCornerShape(10.dp))
                    .padding(horizontal = 12.dp, vertical = 10.dp),
            ) {
                Text(
                    "Demo: demo@thimar.app / ThimarDemo2024",
                    color = Text3Color,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                    lineHeight = 16.sp,
                )
            }
        }
    }
}
