package com.investorlab.app;

import android.content.Intent;
import android.os.Build;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "InvestorLabNative")
public class InvestorLabNativePlugin extends Plugin {
    @PluginMethod
    public void getDeviceInfo(PluginCall call) {
        JSObject result = new JSObject();
        result.put("manufacturer", Build.MANUFACTURER);
        result.put("model", Build.MODEL);
        result.put("androidVersion", Build.VERSION.RELEASE);
        result.put("sdkInt", Build.VERSION.SDK_INT);
        result.put("native", true);
        call.resolve(result);
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.isEmpty() || text.length() > 200000) {
            call.reject("Le contenu est vide ou trop volumineux.");
            return;
        }
        try {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, text);
            getActivity().startActivity(Intent.createChooser(send, "Partager la sauvegarde Investor Lab"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Impossible d'ouvrir le partage Android.", error);
        }
    }
    @PluginMethod
    public void openUrl(PluginCall call) {
        String rawUrl = call.getString("url");
        if (rawUrl == null || rawUrl.length() > 2048) {
            call.reject("Adresse invalide.");
            return;
        }
        try {
            Uri uri = Uri.parse(rawUrl);
            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || !"traoreoma9-bit.github.io".equalsIgnoreCase(uri.getHost())
                    || uri.getPath() == null
                    || !uri.getPath().startsWith("/Investor-Lab/")) {
                call.reject("Seules les pages HTTPS officielles d'Investor Lab sont autorisées.");
                return;
            }
            Intent view = new Intent(Intent.ACTION_VIEW, uri);
            getActivity().startActivity(view);
            call.resolve();
        } catch (Exception error) {
            call.reject("Impossible d'ouvrir le lien dans le navigateur Android.", error);
        }
    }

}
