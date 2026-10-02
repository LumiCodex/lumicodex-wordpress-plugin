<?php
// Run with: php tests/frontend-assets.php
// Small WordPress boundary doubles: exercise plugin hooks without a database.
define('ABSPATH', __DIR__);
class WP_Post { public $post_content = ''; }
$hooks = array();
$scripts = (object) array('registered' => array(), 'queue' => array(), 'default_version' => 'wp-test');
$styles = clone $scripts;
$inline = array();
function add_filter($hook, $callback, $priority = 10, $args = 1) {
    $GLOBALS['hooks'][$hook][$priority][] = array($callback, $args);
}
function add_action($hook, $callback, $priority = 10, $args = 1) { add_filter($hook, $callback, $priority, $args); }
function apply_filters($hook, $value, ...$args) {
    $callbacks = isset($GLOBALS['hooks'][$hook]) ? $GLOBALS['hooks'][$hook] : array();
    ksort($callbacks);
    foreach ($callbacks as $group) foreach ($group as $callback) {
        $value = call_user_func_array($callback[0], array_slice(array_merge(array($value), $args), 0, $callback[1]));
    }
    return $value;
}
function do_action($hook) { apply_filters($hook, null); }
function add_shortcode($tag, $callback) {}
function has_shortcode($content, $tag) { return false !== strpos($content, '[' . $tag . ' '); }
function trailingslashit($url) { return rtrim($url, '/') . '/'; }
function wp_scripts() { return $GLOBALS['scripts']; }
function wp_styles() { return $GLOBALS['styles']; }
function wp_register_script($handle, $src, $deps = array(), $ver = false, $footer = false) {
    if (!isset(wp_scripts()->registered[$handle])) wp_scripts()->registered[$handle] = (object) compact('src', 'ver');
}
function wp_register_style($handle, $src, $deps = array(), $ver = false) {
    if (!isset(wp_styles()->registered[$handle])) wp_styles()->registered[$handle] = (object) compact('src', 'ver');
}
function wp_script_is($handle, $state) { return isset(wp_scripts()->registered[$handle]); }
function wp_enqueue_script($handle, $src = '', $deps = array(), $ver = false, $footer = false) {
    if ($src) wp_register_script($handle, $src, $deps, $ver, $footer);
    wp_scripts()->queue[$handle] = true;
}
function wp_enqueue_style($handle) { wp_styles()->queue[$handle] = true; }
function wp_add_inline_script($handle, $data, $position) { $GLOBALS['inline'][$handle] = $data; }
function plugin_dir_url($file) { return 'https://wordpress.test/wp-content/plugins/lumicodex-advanced/'; }
function wp_json_encode($data) { return json_encode($data); }
function esc_url_raw($url) { return $url; }
function add_query_arg($key, $value, $url) { return $url . (strpos($url, '?') === false ? '?' : '&') . $key . '=' . rawurlencode($value); }

require dirname(__DIR__) . '/lumicodex-advanced.php';

$checks = 0;
function check($condition, $message) {
    if (!$condition) throw new RuntimeException($message);
    $GLOBALS['checks']++;
}
function render_page($content) {
    $GLOBALS['post'] = new WP_Post();
    $GLOBALS['post']->post_content = $content;
    wp_scripts()->queue = array();
    wp_styles()->queue = array();
    do_action('wp_enqueue_scripts');
}

render_page('<lc-grid account-id="a" container-id="b"></lc-grid>');
check(isset(wp_scripts()->queue['lca-legacy-components']), 'lc-grid must load the legacy bundle');
check(isset(wp_styles()->queue['lca-legacy-theme-black']), 'lc-grid must load the legacy theme');
check(!isset(wp_scripts()->queue['lca-coreui']), 'lc-grid must not load CoreUI');

render_page('<lc-embed account-id="a" container-id="b"></lc-embed>');
check(isset(wp_scripts()->queue['lca-coreui']), 'lc-embed must load CoreUI');
check(!isset(wp_scripts()->queue['lca-legacy-components']), 'lc-embed must not load the legacy bundle');

render_page('<LC-GRID></LC-GRID><lc-picture></lc-picture><lumicodex-generic-mediaview></lumicodex-generic-mediaview>');
check(isset(wp_scripts()->queue['lca-coreui'], wp_scripts()->queue['lca-legacy-components']), 'Mixed pages must load both bundles');
check(!lca_content_has_legacy_embed('<lc-grid-settings></lc-grid-settings>'), 'Legacy alias matching must use a tag boundary');
check(lca_content_has_lc_embed('[lc_embed account_id="a"]'), 'Existing shortcodes must still be detected');

render_page('');
check(array_keys(wp_scripts()->queue) === array('lca-frontend-loader'), 'Empty post_content must still include the DOM detector, without component bundles');
$config = $inline['lca-frontend-loader'];
check(strpos($config, 'lumicodex.min.js?ver=latest') !== false, 'Fallback must use the registered CoreUI URL and version');
check(strpos($config, 'lumicodex.image.components.js?ver=0.9.5') !== false, 'Fallback must use the frozen legacy URL');

$allowed = apply_filters('wp_kses_allowed_html', array(), 'post');
check(isset($allowed['lc-grid']['account-id'], $allowed['lc-grid']['container-id']), 'WordPress sanitization must preserve the legacy alias and its attributes');
check(apply_filters('wp_kses_allowed_html', array(), 'other') === array(), 'Other sanitization contexts must be unchanged');

add_filter('script_loader_src', function ($src, $handle) { return $handle === 'lca-coreui' ? 'https://override.test/core.js' : $src; }, 10, 2);
render_page('');
check(strpos($inline['lca-frontend-loader'], 'override.test') !== false, 'Fallback must honor script URL filters');
add_filter('lca_should_enqueue_legacy', function () { return false; });
render_page('<lc-grid></lc-grid>');
check(!isset(wp_scripts()->queue['lca-legacy-components']), 'Explicit opt-out must disable server loading');
check(strpos($inline['lca-frontend-loader'], 'legacy') === false, 'Explicit opt-out must disable browser loading');
add_filter('lca_should_enqueue_lc_embed', function () { return false; });
render_page('');
check(!wp_scripts()->queue, 'Disabling both bundles must also disable the detector');
echo "Passed $checks frontend asset checks.\n";
