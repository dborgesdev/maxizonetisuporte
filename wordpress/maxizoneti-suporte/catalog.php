<?php
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

function youtube($value) {
    $parts = wp_parse_url(trim((string) $value));
    if (!$parts || !in_array($parts['scheme'] ?? '', ['https', 'http'], true)
        || isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])) {
        return null;
    }
    $host = strtolower($parts['host'] ?? '');
    $path = $parts['path'] ?? '';
    $id = '';
    $short = false;
    if ($host === 'youtu.be') {
        $id = trim($path, '/');
    } elseif (in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com'], true)) {
        if ($path === '/watch') {
            parse_str($parts['query'] ?? '', $params);
            $id = $params['v'] ?? '';
        } elseif (preg_match('~^/shorts/([^/]+)/?$~D', $path, $match)) {
            $id = $match[1];
            $short = true;
        }
    }
    if (!is_string($id) || !preg_match('/^[A-Za-z0-9_-]{11}$/D', $id)) {
        return null;
    }
    return ['id' => $id, 'url' => 'https://www.youtube.com/' . ($short ? 'shorts/' : 'watch?v=') . $id, 'isShort' => $short];
}

function public_text($value) {
    return wp_strip_all_tags(html_entity_decode((string) $value, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
}

function terms($taxonomy) {
    $items = get_terms(['taxonomy' => $taxonomy, 'hide_empty' => false]);
    if (is_wp_error($items)) {
        return [];
    }
    $items = array_map(function ($term) use ($taxonomy) {
        $result = ['id' => $term->term_id, 'name' => public_text($term->name), 'slug' => $term->slug,
            'order' => (int) get_term_meta($term->term_id, 'mx_order', true)];
        if ($taxonomy === CATEGORY) {
            $image = wp_get_attachment_image_url((int) get_term_meta($term->term_id, 'mx_image', true), 'medium');
            if ($image) {
                $result['image'] = $image;
            }
        } elseif ($taxonomy === MODEL) {
            $result['manufacturerId'] = (int) get_term_meta($term->term_id, 'mx_maker', true);
        }
        return $result;
    }, $items);
    usort($items, function ($a, $b) { return [$a['order'], $a['id']] <=> [$b['order'], $b['id']]; });
    return $items;
}

function first_term_id($post_id, $taxonomy) {
    $items = get_the_terms($post_id, $taxonomy);
    return $items && !is_wp_error($items) ? (int) $items[0]->term_id : 0;
}

function file_info($id, $type) {
    $mime = get_post_mime_type($id);
    $allowed = $type === 'pdf' ? ['application/pdf'] : ($type === 'image' ? ['image/jpeg', 'image/png'] : []);
    $path = get_attached_file($id);
    if (get_post_type($id) !== 'attachment' || !in_array($mime, $allowed, true) || !$path || !is_readable($path)) {
        return null;
    }
    $url = wp_get_attachment_url($id);
    if (!$url || !in_array(wp_parse_url($url, PHP_URL_SCHEME), ['http', 'https'], true)) {
        return null;
    }
    $metadata = wp_get_attachment_metadata($id);
    $info = ['url' => $url, 'mime' => $mime, 'size' => (int) filesize($path)];
    if ($type === 'image') {
        $info['width'] = (int) ($metadata['width'] ?? 0);
        $info['height'] = (int) ($metadata['height'] ?? 0);
        $info['alt'] = public_text(get_post_meta($id, '_wp_attachment_image_alt', true));
        $info['srcset'] = wp_get_attachment_image_srcset($id, 'large') ?: '';
    }
    $thumbnail = wp_get_attachment_image_url($id, 'medium');
    if ($thumbnail) {
        $info['thumbnail'] = $thumbnail;
    }
    return $info;
}

function featured_image($id) {
    if (!$id || get_post_type($id) !== 'attachment'
        || !in_array(get_post_mime_type($id), ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'], true)
        || !wp_attachment_is_image($id)) {
        return null;
    }
    $image = wp_get_attachment_image_src($id, 'medium_large');
    if (!$image || !$image[1] || !$image[2] || !in_array(wp_parse_url($image[0], PHP_URL_SCHEME), ['http', 'https'], true)) {
        return null;
    }
    $result = ['url' => $image[0], 'width' => $image[1], 'height' => $image[2]];
    $srcset = wp_get_attachment_image_srcset($id, 'medium_large');
    if ($srcset) {
        $result['srcset'] = $srcset;
    }
    return $result;
}

function catalog(\WP_REST_Request $request) {
    $page = max(1, (int) $request['page']);
    $categories = terms(CATEGORY);
    $manufacturers = terms(MAKER);
    $models = terms(MODEL);
    $categories_by_id = array_column($categories, null, 'id');
    $makers_by_id = array_column($manufacturers, null, 'id');
    $models_by_id = array_column($models, null, 'id');
    $query = new \WP_Query([
        'post_type' => POST_TYPE, 'post_status' => 'publish', 'has_password' => false,
        'posts_per_page' => 100, 'paged' => $page, 'orderby' => 'ID', 'order' => 'ASC',
    ]);
    $attachment_ids = [];
    foreach ($query->posts as $post) {
        $attachment_ids[] = (int) get_post_meta($post->ID, 'mx_file', true);
        $attachment_ids[] = (int) get_post_thumbnail_id($post);
    }
    $attachment_ids = array_filter($attachment_ids);
    if ($attachment_ids) {
        _prime_post_caches(array_values(array_unique($attachment_ids)), false, true);
    }
    $materials = [];
    foreach ($query->posts as $post) {
        $category = $categories_by_id[first_term_id($post->ID, CATEGORY)] ?? null;
        if (!$category) {
            continue;
        }
        $manufacturer = $makers_by_id[first_term_id($post->ID, MAKER)] ?? null;
        $model = $models_by_id[first_term_id($post->ID, MODEL)] ?? null;
        if (!$manufacturer || ($model && $model['manufacturerId'] !== $manufacturer['id'])) {
            $model = null;
        }
        $type = get_post_meta($post->ID, 'mx_type', true);
        $video = $type === 'video' ? youtube(get_post_meta($post->ID, 'mx_youtube', true)) : null;
        $file = $video ? null : file_info((int) get_post_meta($post->ID, 'mx_file', true), $type);
        if (!$video && !$file) {
            continue;
        }
        $materials[] = [
            'id' => $post->ID, 'slug' => $post->post_name, 'title' => public_text($post->post_title),
            'description' => public_text(get_post_meta($post->ID, 'mx_description', true)),
            'type' => $type, 'publishedAt' => get_post_time(DATE_ATOM, true, $post),
            'order' => (int) $post->menu_order, 'category' => $category,
            'manufacturer' => $manufacturer, 'model' => $model, 'file' => $file, 'youtube' => $video,
            'featuredImage' => featured_image((int) get_post_thumbnail_id($post)),
        ];
    }
    return rest_ensure_response(compact('categories', 'manufacturers', 'models', 'materials') + ['pages' => (int) $query->max_num_pages]);
}
