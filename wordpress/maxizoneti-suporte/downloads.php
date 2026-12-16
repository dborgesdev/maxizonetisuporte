<?php
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

function download_table() {
    global $wpdb;
    return $wpdb->prefix . 'mx_downloads';
}

function install_downloads() {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table = download_table();
    $charset = $wpdb->get_charset_collate();
    dbDelta("CREATE TABLE $table (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        material_id bigint unsigned NOT NULL,
        material_title text NOT NULL,
        name varchar(120) NOT NULL,
        email varchar(254) NOT NULL,
        requested_at datetime NOT NULL,
        request_token char(64) NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY request_token (request_token),
        KEY requested_at (requested_at),
        KEY material_requested (material_id,requested_at)
    ) $charset;");
}

function create_download(\WP_REST_Request $request) {
    global $wpdb;
    $data = $request->get_json_params();
    $id = $data['materialId'] ?? null;
    $name = $data['name'] ?? null;
    $email = $data['email'] ?? null;
    $key = $data['requestId'] ?? null;
    if (!is_int($id) || $id < 1 || !is_string($name) || !is_string($email) || !is_string($key)
        || !preg_match('/^[a-f0-9-]{36}$/Di', $key)) {
        return new \WP_Error('invalid_request', 'Dados da solicitação inválidos.', ['status' => 400]);
    }
    $name = sanitize_text_field(trim($name));
    $email = trim($email);
    if ($name === '' || strlen($name) > 480 || preg_match_all('/./us', $name) > 120 || strlen($email) > 254 || !is_email($email)) {
        return new \WP_Error('invalid_fields', 'Informe um nome e e-mail válidos.', ['status' => 400]);
    }
    $post = get_post($id);
    if (!$post || $post->post_type !== POST_TYPE || $post->post_status !== 'publish' || $post->post_password || !first_term_id($id, CATEGORY)) {
        return new \WP_Error('not_found', 'Material indisponível.', ['status' => 404]);
    }
    $attachment = (int) get_post_meta($id, 'mx_file', true);
    $file = file_info($attachment, get_post_meta($id, 'mx_type', true));
    if (!$file) {
        return new \WP_Error('not_found', 'Arquivo indisponível.', ['status' => 404]);
    }
    $token = hash_hmac('sha256', wp_json_encode([$id, $name, $email, $key]), wp_salt('nonce'));
    $table = download_table();
    $recorded = $wpdb->get_var($wpdb->prepare("SELECT id FROM $table WHERE request_token = %s", $token));
    if (!$recorded) {
        $address = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
        $rate = 'mx_rate_' . hash_hmac('sha256', $address, wp_salt('auth'));
        $count = (int) get_transient($rate);
        if ($count >= 30) {
            return new \WP_Error('rate_limited', 'Aguarde antes de solicitar outro download.', ['status' => 429]);
        }
        $previous = $wpdb->suppress_errors(true);
        $inserted = $wpdb->query($wpdb->prepare(
            "INSERT INTO $table (material_id,material_title,name,email,requested_at,request_token)
            VALUES (%d,%s,%s,%s,%s,%s) ON DUPLICATE KEY UPDATE id = id",
            $id, public_text($post->post_title), $name, $email, gmdate('Y-m-d H:i:s'), $token
        ));
        $wpdb->suppress_errors($previous);
        if ($inserted === false) {
            return new \WP_Error('registration_failed', 'Não foi possível registrar a solicitação.', ['status' => 503]);
        }
        if ($inserted > 0) {
            set_transient($rate, $count + 1, MINUTE_IN_SECONDS);
        }
    }
    $response = rest_ensure_response(['url' => $file['url']]);
    $response->header('Cache-Control', 'no-store, private');
    return $response;
}
