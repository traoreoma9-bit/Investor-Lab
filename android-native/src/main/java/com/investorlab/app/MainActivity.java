package com.investorlab.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(InvestorLabNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
