package com.cuyax.app.core.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.PhotoLibrary
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.feature.downloads.DownloadsScreen
import com.cuyax.app.feature.gallery.GalleryScreen
import com.cuyax.app.feature.home.HomeScreen
import com.cuyax.app.feature.settings.SettingsScreen
import com.cuyax.app.feature.settings.SettingsViewModel
import com.cuyax.app.feature.tools.ToolsScreen

enum class CuyaxDestination(
    val route: String,
    val labelEn: String,
    val labelId: String,
    val icon: ImageVector
) {
    HOME("home", "Home", "Beranda", Icons.Outlined.Home),
    DOWNLOADS("downloads", "Downloads", "Unduhan", Icons.Outlined.Download),
    TOOLS("tools", "Tools", "Alat", Icons.Outlined.Build),
    GALLERY("gallery", "Gallery", "Galeri", Icons.Outlined.PhotoLibrary),
    SETTINGS("settings", "Settings", "Pengaturan", Icons.Outlined.Settings)
}

@Composable
fun CuyaxAppShell(
    initialSharedUrl: String?,
    settingsViewModel: SettingsViewModel
) {
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination
    val settingsState by settingsViewModel.uiState.collectAsState()

    Scaffold(
        bottomBar = {
            NavigationBar {
                CuyaxDestination.entries.forEach { destination ->
                    val selected = currentDestination?.hierarchy?.any {
                        it.route == destination.route
                    } == true
                    val label = if (settingsState.language == AppLanguage.INDONESIAN) {
                        destination.labelId
                    } else {
                        destination.labelEn
                    }
                    NavigationBarItem(
                        selected = selected,
                        onClick = {
                            navController.navigate(destination.route) {
                                popUpTo(navController.graph.findStartDestination().id) {
                                    saveState = true
                                }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(destination.icon, contentDescription = label) },
                        label = { Text(label) }
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = CuyaxDestination.HOME.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(CuyaxDestination.HOME.route) {
                HomeScreen(
                    language = settingsState.language,
                    initialSharedUrl = initialSharedUrl
                )
            }
            composable(CuyaxDestination.DOWNLOADS.route) {
                DownloadsScreen(language = settingsState.language)
            }
            composable(CuyaxDestination.TOOLS.route) {
                ToolsScreen(language = settingsState.language)
            }
            composable(CuyaxDestination.GALLERY.route) {
                GalleryScreen(language = settingsState.language)
            }
            composable(CuyaxDestination.SETTINGS.route) {
                SettingsScreen(settingsViewModel = settingsViewModel)
            }
        }
    }
}
