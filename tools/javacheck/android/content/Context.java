package android.content;
/** Just enough of Android's Context to run PhotoRepo on a normal computer. */
public abstract class Context {
    public static final int MODE_PRIVATE = 0;
    public abstract SharedPreferences getSharedPreferences(String name, int mode);
}
