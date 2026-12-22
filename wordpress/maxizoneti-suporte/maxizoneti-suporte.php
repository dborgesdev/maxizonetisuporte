<?php
/**
 * Plugin Name: Maxizoneti Suporte Técnico
 * Description: Catálogo técnico e registros de solicitações de download.
 * Version: 1.1.0
 * Requires PHP: 7.4
 */
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

const POST_TYPE = 'material_tecnico';
const CATEGORY = 'mx_especialidade';
const MAKER = 'mx_fabricante';
const MODEL = 'mx_modelo';
const API = 'maxizoneti/v1';
const CAP = 'manage_options';
const CATEGORY_SEED = [
    'alarmes-perimetral' => 'Alarmes e Perimetral',
    'cftv-cameras-ip' => 'CFTV e Câmeras IP',
    'controle-acesso' => 'Controle de Acesso',
    'carregadores-veiculares' => 'Carregadores Veiculares',
    'automatizacao-portas' => 'Automatização de Portas',
    'interfonia-telefonia' => 'Interfonia e Telefonia',
    'outros' => 'Outros',
];

require_once __DIR__ . '/catalog.php';
require_once __DIR__ . '/downloads.php';
require_once __DIR__ . '/admin.php';

add_action('init', __NAMESPACE__ . '\\register_catalog');
add_action('rest_api_init', __NAMESPACE__ . '\\register_api');
register_activation_hook(__FILE__, __NAMESPACE__ . '\\activate');

function register_catalog() {
    $capabilities = array_fill_keys([
        'edit_post', 'read_post', 'delete_post', 'edit_posts', 'edit_others_posts',
        'publish_posts', 'read_private_posts', 'delete_posts', 'delete_private_posts',
        'delete_published_posts', 'delete_others_posts', 'edit_private_posts',
        'edit_published_posts', 'create_posts',
    ], CAP);
    register_post_type(POST_TYPE, [
        'labels' => ['name' => 'Materiais técnicos', 'singular_name' => 'Material técnico', 'add_new_item' => 'Adicionar material técnico'],
        'public' => false, 'show_ui' => true, 'show_in_rest' => false, 'map_meta_cap' => false,
        'supports' => ['title'], 'capabilities' => $capabilities, 'menu_icon' => 'dashicons-media-document',
    ]);
    $term_caps = array_fill_keys(['manage_terms', 'edit_terms', 'delete_terms', 'assign_terms'], CAP);
    foreach ([CATEGORY => 'Especialidades', MAKER => 'Fabricantes', MODEL => 'Modelos'] as $taxonomy => $label) {
        register_taxonomy($taxonomy, POST_TYPE, [
            'label' => $label, 'public' => false, 'show_ui' => true, 'show_in_rest' => false,
            'meta_box_cb' => false, 'capabilities' => $term_caps,
        ]);
    }
}

function activate() {
    register_catalog();
    install_downloads();
    if (get_option('mx_catalog_seeded')) {
        return;
    }
    $position = 0;
    foreach (CATEGORY_SEED as $slug => $name) {
        $term = term_exists($slug, CATEGORY) ?: wp_insert_term($name, CATEGORY, ['slug' => $slug]);
        if (!is_wp_error($term)) {
            update_term_meta((int) $term['term_id'], 'mx_order', $position++);
        }
    }
    add_option('mx_catalog_seeded', 1, '', false);
}

function register_api() {
    register_rest_route(API, '/catalog', [
        'methods' => 'GET', 'callback' => __NAMESPACE__ . '\\catalog',
        'permission_callback' => '__return_true',
        'args' => ['page' => ['type' => 'integer', 'minimum' => 1, 'default' => 1]],
    ]);
    register_rest_route(API, '/downloads', [
        'methods' => 'POST', 'callback' => __NAMESPACE__ . '\\create_download',
        'permission_callback' => '__return_true',
    ]);
}
