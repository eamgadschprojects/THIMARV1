package com.example.thimarv1.data

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.stateIn
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class SensorViewModel : ViewModel() {

    var lastReadingTime by mutableStateOf<String?>(null)
        private set

    val readings = SensorRepository.readings()
        .onEach { r ->
            lastReadingTime = r.lastUpdated?.let { ms ->
                SimpleDateFormat("MMM d, h:mm a", Locale.getDefault()).format(Date(ms))
            }
        }
        .stateIn(
            scope        = viewModelScope,
            started      = SharingStarted.WhileSubscribed(5_000),
            initialValue = SensorReadings(),
        )
}
