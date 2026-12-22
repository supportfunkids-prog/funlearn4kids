package dev.funkids.play.pilot;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.hardware.biometrics.*;
import android.os.*;
import android.speech.tts.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final String ROOT="https://appassets.androidplatform.net/";
    private final String[] groups={"Little Explorers · 1–3","Curious Minds · 4–5","Young Achievers · 6–8","Smart Scholars · 9–10"};
    private WebView web;
    private SharedPreferences prefs;
    private TextToSpeech speech;
    private boolean ready,visible;
    private AlertDialog panel;
    private CancellationSignal request;
    private int dp(int size){return Math.round(size*getResources().getDisplayMetrics().density);}
    private void note(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        prefs=getSharedPreferences("adult",MODE_PRIVATE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        LinearLayout root=new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xff174d54);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return WindowInsets.CONSUMED;
        });
        LinearLayout bar=new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        TextView title=new TextView(this);
        title.setText("Offline  ·  Guest");
        title.setTextColor(Color.WHITE);
        title.setPadding(dp(12),0,0,0);
        bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
        Button parent=new Button(this);
        parent.setAllCaps(false);
        parent.setText("Parent Corner");
        parent.setOnClickListener(v->unlock());
        bar.addView(parent);
        root.addView(bar);
        web=new WebView(this);
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::goBack);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                String u=r.getUrl().toString();
                if(u.startsWith(ROOT)){
                    String name=u.substring(ROOT.length()).split("#",2)[0];
                    String type=null;
                    if(name.equals("index.html"))type="text/html";
                    if(name.equals("app.js"))type="application/javascript";
                    if(name.equals("hills.svg"))type="image/svg+xml";
                    if(name.matches("animal-[0-7][.]ogg"))type="audio/ogg";
                    if(type!=null)try{
                        return new WebResourceResponse(type,type.equals("audio/ogg")?null:"UTF-8",getAssets().open(name));
                    }catch(java.io.IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",null,null);
            }
        });
        speech=new TextToSpeech(this,status->ready=status==TextToSpeech.SUCCESS);
        web.addJavascriptInterface(new Narration(),"Offline");
        fresh();
    }
    private void fresh(){
        if(speech!=null)speech.stop();
        if(web.getUrl()==null)web.loadUrl(ROOT+"index.html#"+prefs.getInt("group",2));
        else web.evaluateJavascript("location.replace('"+ROOT+"index.html#"+prefs.getInt("group",2)+"');location.reload()",null);
    }
    public final class Narration{
        @JavascriptInterface public void stop(){runOnUiThread(()->{if(speech!=null)speech.stop();});}
        @JavascriptInterface public void say(String words,String language){
            if(words==null||words.length()>256)return;
            runOnUiThread(()->{
                if(!visible)return;
                Set<Voice> voices=ready?speech.getVoices():null;
                if(voices!=null)for(Voice v:voices){
                    if(!v.isNetworkConnectionRequired()&&v.getLocale().getLanguage().equals(language)
                       &&!v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)
                       &&speech.setVoice(v)==TextToSpeech.SUCCESS){
                        speech.setSpeechRate(prefs.getBoolean("slow",false)?.72f:.93f);
                        if(speech.speak(words,TextToSpeech.QUEUE_FLUSH,null,"lesson")==TextToSpeech.SUCCESS)return;
                    }
                }
                note("Install an offline "+("nl".equals(language)?"Dutch":"English")+" voice in Android settings.");
            });
        }
    }
    private void unlock(){
        if(request!=null||panel!=null)return;
        if(!getSystemService(KeyguardManager.class).isDeviceSecure()){
            note("Set a device PIN, pattern or password to use Parent Corner.");return;
        }
        CancellationSignal token=new CancellationSignal();
        request=token;
        new BiometricPrompt.Builder(this).setTitle("Unlock Parent Corner")
            .setAllowedAuthenticators(BiometricManager.Authenticators.DEVICE_CREDENTIAL)
            .build().authenticate(token,getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
                @Override public void onAuthenticationError(int code,CharSequence message){
                    if(request==token){request=null;note("Parent Corner locked");}
                }
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result){
                    if(request!=token)return;
                    request=null;
                    if(visible&&!isFinishing()&&!isDestroyed())settings();
                }
            });
    }
    // Only called inside the device-credential protected settings dialog.
    // Local mock creative only. No network, impression reporting or purchase state.
    private void addSponsorPreview(LinearLayout box){
        TextView plan=new TextView(this);
        plan.setText("All levels stay free. Lessons always run without ads. This pilot previews a sponsor placement for adults only.");
        plan.setPadding(0,dp(22),0,dp(10));
        box.addView(plan);
        TextView card=new TextView(this);
        card.setBackgroundColor(Color.rgb(229,245,241));
        card.setTextColor(Color.rgb(19,66,65));
        card.setTextSize(16);
        card.setPadding(dp(16),dp(16),dp(16),dp(16));
        card.setText("ADVERTISEMENT  ·  SAMPLE ONLY\n\nFamily book club\nDiscover a new story to read together each week.\n\nFictional sponsor. No links or tracking.");
        box.addView(card);
        CheckBox preview=new CheckBox(this);
        preview.setText("Preview ad-free Premium (this screen only, no charge)");
        preview.setMinHeight(dp(48));
        preview.setOnCheckedChangeListener((button,adFree)->
            card.setVisibility(adFree ? View.GONE : View.VISIBLE));
        box.addView(preview);
    }
    private void settings(){
        LinearLayout box=new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(20),dp(10),dp(20),dp(8));
        TextView about=new TextView(this);
        about.setText("Choose a starting group for new sessions. Only these settings are saved. Scores stay in memory. Anyone who knows the device lock can open this screen.");
        box.addView(about);
        Button feedback=new Button(this);
        feedback.setText("Family feedback");
        feedback.setAllCaps(false);
        feedback.setOnClickListener(v->{panel.dismiss();feedbackForm();});
        box.addView(feedback);
        RadioGroup options=new RadioGroup(this);
        for(int i=0;i<groups.length;i++){
            RadioButton row=new RadioButton(this);
            row.setId(100+i);row.setText(groups[i]);options.addView(row);
        }
        options.check(100+prefs.getInt("group",2));
        box.addView(options);
        CheckBox slow=new CheckBox(this);
        slow.setText("Slower narration");slow.setChecked(prefs.getBoolean("slow",false));
        box.addView(slow);
        addSponsorPreview(box);
        ScrollView scroll=new ScrollView(this);scroll.addView(box);
        panel=new AlertDialog.Builder(this).setTitle("Parent Corner").setView(scroll)
          .setNegativeButton("Lock",null).setPositiveButton("Save",(d,k)->{
             prefs.edit().putInt("group",options.getCheckedRadioButtonId()-100).putBoolean("slow",slow.isChecked()).apply();
             note("Saved. Starting group applies next session.");
          }).setNeutralButton("Clear scores & restart",(d,k)->fresh()).create();
        guard();
    }
    private void feedbackForm(){
        LinearLayout form=new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(20),dp(10),dp(20),dp(8));
        TextView info=new TextView(this);
        info.setText("Adults only. Choose a topic and result. Share the summary with your test organiser or use private feedback in Google Play. Do not include names, photos or other child details. Your chosen app may show your account to the recipient.");
        form.addView(info);
        Spinner topic=new Spinner(this), result=new Spinner(this);
        topic.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,
            new String[]{"Getting started","Maths and tables","Writing slate","Spelling","Dutch","Animal sounds","Offline play","Parent controls","Other lessons"}));
        result.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,
            new String[]{"Worked well","Confusing instructions","Too easy","Too hard","Wrong answer accepted","Correct answer rejected","Sound issue","Layout issue","App stopped"}));
        form.addView(topic,new LinearLayout.LayoutParams(-1,dp(54)));
        form.addView(result,new LinearLayout.LayoutParams(-1,dp(54)));
        TextView summary=new TextView(this);
        form.addView(summary);
        AdapterView.OnItemSelectedListener update=new AdapterView.OnItemSelectedListener(){
            public void onNothingSelected(AdapterView<?> v){}
            public void onItemSelected(AdapterView<?> v,View row,int pos,long id){
                summary.setText("FunKids 0.2 • "+topic.getSelectedItem()+" • "+result.getSelectedItem());
            }
        };
        topic.setOnItemSelectedListener(update);result.setOnItemSelectedListener(update);
        ScrollView scroll=new ScrollView(this);scroll.addView(form);
        panel=new AlertDialog.Builder(this).setTitle("Family feedback").setView(scroll)
           .setNegativeButton("Lock",null).setPositiveButton("Share…",(d,k)->{
               Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,summary.getText().toString());
               try{startActivity(Intent.createChooser(send,"Send to your test organiser"));}
               catch(ActivityNotFoundException e){note("No sharing app available");}
           }).create();
        guard();
    }
    private void guard(){
        AlertDialog current=panel;
        panel.setOnDismissListener(d->{if(panel==current)panel=null;});
        panel.show();
        web.postDelayed(()->{if(panel==current)current.dismiss();},60000);
    }
    @Override public void onBackPressed(){goBack();}
    private void goBack(){
        web.evaluateJavascript("document.querySelector('.routes') ? 'home' : (home(),'menu')",r->{
            if("\"home\"".equals(r))finish();
        });
    }
    @Override protected void onResume(){super.onResume();visible=true;web.onResume();}
    @Override protected void onPause(){
        visible=false;
        if(panel!=null)panel.dismiss();
        speech.stop();web.evaluateJavascript("silence()",null);web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy(){
        if(request!=null){request.cancel();request=null;}
        ready=false;speech.shutdown();speech=null;web.destroy();super.onDestroy();
    }
}
