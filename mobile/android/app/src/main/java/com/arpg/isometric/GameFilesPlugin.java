package com.arpg.isometric;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

// Uses Android's document picker: no broad storage permission or arbitrary paths.
@CapacitorPlugin(name = "GameFiles")
public class GameFilesPlugin extends Plugin {
    @PluginMethod
    public void exportSave(PluginCall call) {
        String json = call.getString("json", "");
        try {
            if (json.getBytes(StandardCharsets.UTF_8).length > 2 * 1024 * 1024) {
                call.reject("The save exceeds 2 MB."); return;
            }
            JSONObject save = new JSONObject(json);
            if (!save.has("cls") || !save.has("lv")) {
                call.reject("The adventure data is missing."); return;
            }
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("application/json");
            intent.putExtra(Intent.EXTRA_TITLE, "arpg-save-" + new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date()) + ".json");
            getActivity().runOnUiThread(() -> startActivityForResult(call, intent, "saveDocument"));
        } catch (Exception error) { call.reject("Could not prepare the save file.", error); }
    }

    @ActivityCallback
    private void saveDocument(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject response = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            response.put("saved", false); call.resolve(response); return;
        }
        try (OutputStream stream = getContext().getContentResolver().openOutputStream(result.getData().getData(), "wt")) {
            if (stream == null) throw new java.io.IOException("No output stream");
            stream.write(call.getString("json", "").getBytes(StandardCharsets.UTF_8));
            response.put("saved", true); call.resolve(response);
        } catch (Exception error) { call.reject("Could not write the save file.", error); }
    }
}
