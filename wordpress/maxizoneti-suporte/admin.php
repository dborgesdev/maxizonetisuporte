<?php
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

add_action('add_meta_boxes_' . POST_TYPE, function () {
    add_meta_box('mx_details', 'Dados do material', __NAMESPACE__ . '\\material_box', POST_TYPE, 'normal', 'high');
});
add_action('admin_enqueue_scripts', function () {
    $screen = get_current_screen();
    if ($screen && ($screen->post_type === POST_TYPE || in_array($screen->taxonomy, [CATEGORY, MAKER, MODEL], true))) {
        wp_enqueue_media();
        wp_enqueue_script('mx-admin', plugins_url('admin.js', __FILE__), ['jquery'], '1.0.0', true);
    }
});

function media_field($name, $value, $mime, $label) {
    printf('<input type="number" min="1" name="%1$s" id="%1$s" value="%2$s" aria-label="%3$s"> <button class="button mx-media" type="button" data-input="%1$s" data-mime="%4$s">Selecionar na mídia</button>',
        esc_attr($name), $value ? esc_attr($value) : '', esc_attr($label), esc_attr($mime));
}

function term_select($name, $taxonomy, $value, $placeholder, $required = false) {
    printf('<select name="%1$s" id="%1$s"%2$s><option value="">%3$s</option>',
        esc_attr($name), $required ? ' required' : '', esc_html($placeholder));
    foreach (terms($taxonomy) as $term) {
        printf('<option value="%s" %s data-maker="%s">%s</option>', esc_attr($term['id']),
            selected($value, $term['id'], false), esc_attr($term['manufacturerId'] ?? ''), esc_html($term['name']));
    }
    echo '</select>';
}

function material_box($post) {
    wp_nonce_field('mx_save_material', 'mx_material_nonce');
    $meta = function ($key) use ($post) { return get_post_meta($post->ID, $key, true); };
    echo '<p><label for="mx_description">Descrição</label><br><textarea name="mx_description" id="mx_description" class="large-text" rows="4">' . esc_textarea($meta('mx_description')) . '</textarea></p>';
    foreach (['mx_category' => [CATEGORY, 'Especialidade', 'Selecione'], 'mx_maker' => [MAKER, 'Fabricante', 'Não se aplica'], 'mx_model' => [MODEL, 'Modelo', 'Não se aplica']] as $key => [$taxonomy, $label, $placeholder]) {
        printf('<p><label for="%s">%s</label><br>', esc_attr($key), esc_html($label));
        term_select($key, $taxonomy, first_term_id($post->ID, $taxonomy), $placeholder, $taxonomy === CATEGORY);
        echo '</p>';
    }
    echo '<p><label for="mx_type">Tipo de material</label><br><select name="mx_type" id="mx_type" required><option value="">Selecione</option>';
    foreach (['pdf' => 'PDF', 'image' => 'Imagem (JPEG ou PNG)', 'video' => 'Vídeo (YouTube)'] as $type => $label) {
        printf('<option value="%s" %s>%s</option>', esc_attr($type), selected($meta('mx_type'), $type, false), esc_html($label));
    }
    echo '</select></p><p id="mx_file_row"><label for="mx_file">Arquivo na biblioteca de mídia</label><br>';
    media_field('mx_file', $meta('mx_file'), '', 'ID do arquivo');
    echo '</p><p id="mx_youtube_row"><label for="mx_youtube">URL do YouTube</label><br><input type="url" id="mx_youtube" name="mx_youtube" class="large-text" value="' . esc_attr($meta('mx_youtube')) . '"></p>';
}

function require_material($material, $condition) {
    if (!$condition) {
        wp_die(esc_html($material), 'Material inválido', ['response' => 422, 'back_link' => true]);
    }
}

function posted($key) {
    $value = $_POST[$key] ?? '';
    return is_string($value) ? wp_unslash($value) : '';
}

function admin_allowed($action, $field = '_wpnonce') {
    return current_user_can(CAP) && wp_verify_nonce(posted($field), $action);
}

function next_order($category, $exclude = 0) {
    $query = new \WP_Query([
        'post_type' => POST_TYPE, 'post_status' => ['publish', 'draft', 'pending', 'private', 'future'],
        'tax_query' => [['taxonomy' => CATEGORY, 'field' => 'term_id', 'terms' => $category]],
        'post__not_in' => [$exclude], 'posts_per_page' => 1, 'orderby' => ['menu_order' => 'DESC', 'ID' => 'DESC'],
        'no_found_rows' => true,
    ]);
    return $query->posts ? ((int) $query->posts[0]->menu_order + 1) : 0;
}

add_filter('wp_insert_post_data', function ($data, $postarr) {
    if ($data['post_type'] !== POST_TYPE || (!isset($_POST['mx_material_nonce']) && posted('action') !== 'editpost')) {
        return $data;
    }
    require_material('Ação não autorizada.', admin_allowed('mx_save_material', 'mx_material_nonce'));
    $category = absint(posted('mx_category'));
    $maker = absint(posted('mx_maker'));
    $model = absint(posted('mx_model'));
    $type = posted('mx_type');
    require_material('Informe o título e uma especialidade válida.', trim(wp_unslash($data['post_title'])) !== '' && $category && term_exists($category, CATEGORY));
    require_material('Selecione um fabricante válido.', !$maker || term_exists($maker, MAKER));
    require_material('O modelo deve pertencer ao fabricante selecionado.',
        !$model || ($maker && term_exists($model, MODEL) && (int) get_term_meta($model, 'mx_maker', true) === $maker));
    require_material('Selecione PDF, imagem ou vídeo.', in_array($type, ['pdf', 'image', 'video'], true));
    if ($type === 'video') {
        require_material('Informe uma URL válida do YouTube.', youtube(posted('mx_youtube')));
    } else {
        $id = absint(posted('mx_file'));
        $info = file_info($id, $type);
        $path = get_attached_file($id);
        $mimes = $type === 'pdf' ? ['pdf' => 'application/pdf'] : ['jpg|jpeg' => 'image/jpeg', 'png' => 'image/png'];
        $valid = $path && is_readable($path) ? wp_check_filetype_and_ext($path, basename($path), $mimes) : [];
        require_material('Selecione um arquivo válido do tipo informado.', $info && ($valid['type'] ?? '') === $info['mime']);
        if ($type === 'pdf') {
            $handle = fopen($path, 'rb');
            $signature = $handle ? fread($handle, 5) : '';
            if ($handle) {
                fclose($handle);
            }
            require_material('O arquivo selecionado não é um PDF válido.', $signature === '%PDF-');
        } else {
            $original = wp_get_original_image_path($id) ?: $path;
            $dimensions = wp_getimagesize($original);
            require_material('A imagem original deve ter até 4096 px no maior lado e até 10 MB.',
                $dimensions && max($dimensions[0], $dimensions[1]) <= 4096 && filesize($original) <= 10 * MB_IN_BYTES);
        }
    }
    $id = (int) ($postarr['ID'] ?? 0);
    $current = $id ? get_post($id) : null;
    if (!$current || first_term_id($id, CATEGORY) !== $category) {
        $data['menu_order'] = next_order($category, $id);
    } else {
        $data['menu_order'] = $current->menu_order;
    }
    if ($current && $current->post_name && $current->post_status === 'publish') {
        $data['post_name'] = $current->post_name;
    }
    return $data;
}, 10, 2);

add_action('save_post_' . POST_TYPE, function ($post_id) {
    if (wp_is_post_autosave($post_id) || wp_is_post_revision($post_id) || !admin_allowed('mx_save_material', 'mx_material_nonce')) {
        return;
    }
    foreach (['mx_category' => CATEGORY, 'mx_maker' => MAKER, 'mx_model' => MODEL] as $field => $taxonomy) {
        $id = absint(posted($field));
        wp_set_object_terms($post_id, $id ? [$id] : [], $taxonomy);
    }
    $type = posted('mx_type');
    update_post_meta($post_id, 'mx_type', $type);
    update_post_meta($post_id, 'mx_description', wp_slash(sanitize_textarea_field(posted('mx_description'))));
    if ($type === 'video') {
        $video = youtube(posted('mx_youtube'));
        update_post_meta($post_id, 'mx_youtube', $video['url']);
        delete_post_meta($post_id, 'mx_file');
    } else {
        update_post_meta($post_id, 'mx_file', absint(posted('mx_file')));
        delete_post_meta($post_id, 'mx_youtube');
    }
});

foreach ([CATEGORY, MODEL] as $taxonomy) {
    add_action($taxonomy . '_add_form_fields', function () use ($taxonomy) {
        echo '<div class="form-field">';
        classification_fields($taxonomy, 0);
        echo '</div>';
    });
    add_action($taxonomy . '_edit_form_fields', function ($term) use ($taxonomy) {
        echo '<tr class="form-field"><th scope="row">' . ($taxonomy === CATEGORY ? 'Imagem' : 'Fabricante') . '</th><td>';
        classification_fields($taxonomy, $term->term_id);
        echo '</td></tr>';
    });
}

function classification_fields($taxonomy, $id) {
    wp_nonce_field('mx_classification', 'mx_term_nonce');
    if ($taxonomy === CATEGORY) {
        echo '<label for="mx_term_image">Imagem da especialidade (opcional)</label><br>';
        media_field('mx_term_image', get_term_meta($id, 'mx_image', true), 'image', 'ID da imagem');
    } else {
        echo '<label for="mx_term_maker">Fabricante do modelo</label><br>';
        term_select('mx_term_maker', MAKER, get_term_meta($id, 'mx_maker', true), 'Selecione', true);
    }
}

function validate_classification($taxonomy, $id = 0) {
    if (!in_array($taxonomy, [CATEGORY, MODEL], true) || !isset($_POST['mx_term_nonce'])) {
        return;
    }
    require_material('Ação não autorizada.', admin_allowed('mx_classification', 'mx_term_nonce'));
    if ($taxonomy === CATEGORY) {
        $image = absint(posted('mx_term_image'));
        require_material('Selecione uma imagem JPEG ou PNG.', !$image || file_info($image, 'image'));
        return;
    }
    $maker = absint(posted('mx_term_maker'));
    require_material('Selecione o fabricante deste modelo.', $maker && term_exists($maker, MAKER));
    require_material('Reclassifique os materiais antes de trocar o fabricante deste modelo.',
        !$id || !classification_in_use($id, MODEL) || $maker === (int) get_term_meta($id, 'mx_maker', true));
}

add_filter('pre_insert_term', function ($name, $taxonomy) {
    validate_classification($taxonomy);
    return $name;
}, 10, 2);
add_action('edit_terms', function ($id, $taxonomy) { validate_classification($taxonomy, $id); }, 10, 2);

add_action('created_term', function ($id, $tt_id, $taxonomy) {
    if (!in_array($taxonomy, [CATEGORY, MAKER, MODEL], true)) {
        return;
    }
    $positions = array_column(terms($taxonomy), 'order');
    update_term_meta($id, 'mx_order', ($positions ? max($positions) : -1) + 1);
    save_classification($id, $tt_id, $taxonomy);
}, 10, 3);
add_action('edited_term', __NAMESPACE__ . '\\save_classification', 10, 3);

function save_classification($id, $tt_id, $taxonomy) {
    if (!admin_allowed('mx_classification', 'mx_term_nonce')) {
        return;
    }
    if ($taxonomy === CATEGORY) {
        update_term_meta($id, 'mx_image', absint(posted('mx_term_image')));
    } elseif ($taxonomy === MODEL) {
        update_term_meta($id, 'mx_maker', absint(posted('mx_term_maker')));
    }
}

function classification_in_use($id, $taxonomy) {
    $objects = get_objects_in_term($id, $taxonomy);
    return !is_wp_error($objects) && !empty($objects);
}

// O WordPress dispara pre_delete_term como ação antes da mutação.
add_action('pre_delete_term', function ($term, $taxonomy) {
    if (in_array($taxonomy, [CATEGORY, MAKER, MODEL], true)) {
        require_material('Reclassifique os materiais antes de excluir este termo.', !classification_in_use($term, $taxonomy));
    }
    if ($taxonomy === MAKER) {
        foreach (terms(MODEL) as $model) {
            require_material('Remova ou reatribua os modelos antes de excluir este fabricante.', $model['manufacturerId'] !== (int) $term);
        }
    }
}, 10, 2);

require_once __DIR__ . '/admin-pages.php';
