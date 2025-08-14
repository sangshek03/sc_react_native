import android.content.ContentValues
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Log
import androidx.annotation.RequiresApi
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.io.File
import java.io.IOException

class NoMediaModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName() = "NoMediaModule"

    @ReactMethod
    fun hideMediaFolders(folders: ReadableArray, promise: Promise) {
        try {
            for (i in 0 until folders.size()) {
                val relativePath = folders.getString(i) ?: continue

                val fullPath = File(
                    Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES).parentFile,
                    relativePath
                )

                if (!fullPath.exists()) {
                    fullPath.mkdirs()
                }

                val nomediaFile = File(fullPath, ".nomedia")

                if (!nomediaFile.exists()) {
                    val created = nomediaFile.createNewFile()
                    if (!created) {
                        throw IOException("Failed to create .nomedia in $relativePath")
                    }
                }
            }

            promise.resolve("All .nomedia files created successfully")
        } catch (e: Exception) {
            e.printStackTrace()
            promise.reject("ERROR", "Failed to hide media folders: ${e.message}")
        }
    }










    @ReactMethod
    fun unhideMediaFolder(folderType: String, promise: Promise) {
        try {
            val basePath = when (folderType.lowercase()) {
                "image" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES)
                "video" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES)
                "audio" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC)
                "document" -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS)
                else -> Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            }

            val targetFolder = File(basePath, "HiAstro")
            val noMediaFile = File(targetFolder, ".nomedia")

            if (noMediaFile.exists()) {
                noMediaFile.delete()
            }

            promise.resolve("Folder unhidden from media scanner.")
        } catch (e: Exception) {
            e.printStackTrace()
            promise.reject("UNHIDE_ERROR", "Error removing .nomedia: ${e.message}")
        }
    }

}
