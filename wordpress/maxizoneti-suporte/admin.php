<?php
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

add_action('add_meta_boxes_' . POST_TYPE, function () {
    add_meta_box('mx_details', 'Dados do material', __NAMESPACE__ . '\\material_box', POST_TYPE, 'normal', 'high');
    add_meta_box('mx_featured', 'Imagem destacada', __NAMESPACE__ . '\\featured_box', POST_TYPE, 'side');
});
add_action('admin_enqueue_scripts', function () {
    $screen = get_current_screen();
    if ($screen && ($screen->post_type === POST_TYPE || in_array($screen->taxonomy, [CATEGORY, MAKER, MODEL], true))) {
        wp_enqueue_media();
        wp_enqueue_script('mx-admin', plugins_url('admin.js', __FILE__), ['jquery'], (string) filemtime(__DIR__ . '/admin.js'), true);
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
        printf(' <button type="button" class="button mx-quick-toggle" aria-label="%1$s" aria-controls="%2$s-quick" aria-expanded="false">+ Adicionar</button></p>',
            esc_attr('Adicionar ' . strtolower($label)), esc_attr($key));
        printf('<div id="%1$s-quick" class="mx-quick-term" data-taxonomy="%2$s" data-select="%1$s" hidden>
            <label for="%1$s-quick-name">%3$s</label><br><input id="%1$s-quick-name" type="text" maxlength="200" class="regular-text">
            <button type="button" class="button button-secondary mx-quick-save">Cadastrar</button>
            <button type="button" class="button-link mx-quick-cancel">Cancelar</button>
            </div>', esc_attr($key), esc_attr($taxonomy), esc_html('Nome da classificação — ' . $label));
        printf('<p id="%s-feedback" role="status" aria-live="polite"></p>', esc_attr($key));
    }
    echo '<p><label for="mx_type">Tipo de material</label><br><select name="mx_type" id="mx_type" required><option value="">Selecione</option>';
    foreach (['pdf' => 'PDF', 'image' => 'Imagem (JPEG ou PNG)', 'video' => 'Vídeo (YouTube)'] as $type => $label) {
        printf('<option value="%s" %s>%s</option>', esc_attr($type), selected($meta('mx_type'), $type, false), esc_html($label));
    }
    echo '</select></p><p id="mx_file_row"><label for="mx_file">Arquivo na biblioteca de mídia</label><br>';
    media_field('mx_file', $meta('mx_file'), '', 'ID do arquivo');
    echo '</p><p id="mx_youtube_row"><label for="mx_youtube">URL do YouTube</label><br><input type="url" id="mx_youtube" name="mx_youtube" class="large-text" value="' . esc_attr($meta('mx_youtube')) . '"></p>';
}

function featured_box($post) {
    $id = (int) get_post_thumbnail_id($post);
    $preview = $id ? wp_get_attachment_image($id, 'medium', false, ['style' => 'max-width:100%;height:auto', 'alt' => '']) : '';
    echo '<p>Imagem opcional para personalizar a apresentação deste material na biblioteca técnica. Caso não seja selecionada, será utilizado o ícone padrão.</p>';
    printf('<input type="hidden" id="mx_featured_image" name="mx_featured_image" value="%d"><div id="mx_featured_preview">%s</div>',
        $id, $preview); // HTML gerado internamente pelo WordPress.
    printf('<p><button type="button" class="button" id="mx_featured_pick">%s</button> <button type="button" class="button-link-delete" id="mx_featured_remove"%s>Remover imagem</button></p>',
        $id ? 'Substituir imagem' : 'Selecionar imagem', $id ? '' : ' hidden');
    echo '<p id="mx_featured_status" role="status" aria-live="polite"></p>';
}

add_action('wp_ajax_mx_create_classification', function () {
    if (!admin_allowed('mx_save_material', 'nonce')) {
        wp_send_json_error(['message' => 'Ação não autorizada. Reabra o material e tente novamente.'], 403);
    }
    $taxonomy = posted('taxonomy');
    if (!in_array($taxonomy, [CATEGORY, MAKER, MODEL], true)) {
        wp_send_json_error(['message' => 'Classificação inválida.'], 400);
    }
    if (!classification_editor_lock()) {
        wp_send_json_error(['message' => 'Uma reclassificação está em andamento. Tente novamente.'], 409);
    }
    $name = sanitize_text_field(posted('name'));
    if (!preg_match('/^.{1,200}$/us', $name)) {
        wp_send_json_error(['message' => 'Informe um nome de até 200 caracteres.'], 400);
    }
    $maker = absint(posted('manufacturer'));
    if ($taxonomy === MODEL && (!$maker || !term_exists($maker, MAKER))) {
        wp_send_json_error(['message' => 'Selecione o fabricante antes de cadastrar o modelo.'], 400);
    }
    if (get_term_by('name', $name, $taxonomy) || get_term_by('slug', sanitize_title($name), $taxonomy)) {
        wp_send_json_error(['message' => 'Já existe uma classificação com esse nome. Selecione-a na lista.'], 409);
    }
    $created = wp_insert_term($name, $taxonomy);
    if (is_wp_error($created)) {
        $duplicate = $created->get_error_code() === 'term_exists';
        wp_send_json_error(['message' => $duplicate ? 'Já existe uma classificação com esse nome.' : 'Não foi possível cadastrar a classificação.'], $duplicate ? 409 : 500);
    }
    $id = (int) $created['term_id'];
    $link = $taxonomy === MODEL ? add_term_meta($id, 'mx_maker', $maker, true) : true;
    if (!$link || is_wp_error($link)) {
        $linked_maker = (int) get_term_meta($id, 'mx_maker', true);
        if (!$linked_maker) {
            wp_delete_term($id, $taxonomy);
        }
        if ($linked_maker !== $maker) {
            wp_send_json_error(['message' => 'Não foi possível vincular o modelo ao fabricante informado.'], 409);
        }
    }
    wp_send_json_success([
        'id' => $id,
        'name' => public_text(get_term($id, $taxonomy)->name),
        'manufacturerId' => $taxonomy === MODEL ? $maker : null,
    ], 201);
});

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
    require_material('Uma reclassificação está em andamento. Tente salvar novamente.', classification_editor_lock());
    $category = absint(posted('mx_category'));
    $maker = absint(posted('mx_maker'));
    $model = absint(posted('mx_model'));
    $type = posted('mx_type');
    require_material('Informe o título e uma especialidade válida.', trim(wp_unslash($data['post_title'])) !== '' && $category && term_exists($category, CATEGORY));
    require_material('Selecione um fabricante válido.', !$maker || term_exists($maker, MAKER));
    require_material('O modelo deve pertencer ao fabricante selecionado.',
        !$model || ($maker && term_exists($model, MODEL) && (int) get_term_meta($model, 'mx_maker', true) === $maker));
    require_material('Selecione PDF, imagem ou vídeo.', in_array($type, ['pdf', 'image', 'video'], true));
    if (isset($_POST['mx_featured_image'])) {
        $featured = absint(posted('mx_featured_image'));
        require_material('Selecione um anexo de imagem válido para a imagem destacada.',
            !$featured || featured_image($featured));
    }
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
    if (isset($_POST['mx_featured_image'])) {
        $featured = absint(posted('mx_featured_image'));
        if ($featured) {
            set_post_thumbnail($post_id, $featured);
        } else {
            delete_post_thumbnail($post_id);
        }
    }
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
    require_material('Uma reclassificação está em andamento. Tente salvar novamente.', classification_editor_lock());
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
    global $wpdb;
    // A contagem nativa inclui publicados. Aqui também protegemos vínculos recuperáveis.
    $linked = $wpdb->get_var($wpdb->prepare(
        "SELECT 1 FROM {$wpdb->term_taxonomy} AS tt
         INNER JOIN {$wpdb->term_relationships} AS tr ON tr.term_taxonomy_id = tt.term_taxonomy_id
         INNER JOIN {$wpdb->posts} AS p ON p.ID = tr.object_id
         WHERE tt.term_id = %d AND tt.taxonomy = %s AND p.post_type = %s LIMIT 1",
        $id, $taxonomy, POST_TYPE
    ));
    return (bool) $linked || $wpdb->last_error !== '';
}

function classification_deletion_block($term, $taxonomy) {
    if ($taxonomy === CATEGORY && (int) (default_classification_category()->term_id ?? 0) === (int) $term) {
        return 'Outros é a especialidade padrão que recebe materiais reclassificados e deve ser preservada.';
    }
    if (classification_in_use($term, $taxonomy)) {
        return 'Esta classificação tem materiais vinculados. Use Excluir na listagem e confirme a reclassificação.';
    }
    if ($taxonomy === MAKER && get_terms([
        'taxonomy' => MODEL, 'hide_empty' => false, 'fields' => 'ids', 'number' => 1, 'cache_results' => false,
        'meta_key' => 'mx_maker', 'meta_value' => (int) $term,
    ])) {
        return 'Este fabricante tem modelos vinculados. Use Excluir na listagem e confirme a reclassificação.';
    }
    return '';
}

add_action('pre_delete_term', function ($term, $taxonomy) {
    if (!in_array($taxonomy, [CATEGORY, MAKER, MODEL], true)) {
        return;
    }
    $message = classification_deletion_block($term, $taxonomy);
    if (!$message) {
        return;
    }
    if (wp_doing_ajax() && posted('action') === 'delete-tag') {
        // O JavaScript nativo só restaura a linha no callback de sucesso HTTP.
        wp_send_json_error(['mxClassificationDeletion' => $message]);
    }
    wp_die(esc_html($message), 'Exclusão bloqueada', ['response' => 409, 'back_link' => true]);
}, 10, 2);

foreach ([CATEGORY, MAKER, MODEL] as $taxonomy) {
    add_filter($taxonomy . '_row_actions', function ($actions, $term) use ($taxonomy) {
        if (!isset($actions['delete']) || !classification_deletion_block($term->term_id, $taxonomy)) {
            return $actions;
        }
        $actions['delete'] = sprintf('<a href="%s">Excluir</a>', esc_url(classification_confirmation_url($taxonomy, [$term->term_id])));
        return $actions;
    }, 10, 2);
    add_filter('bulk_actions-edit-' . $taxonomy, function ($actions) {
        if (isset($actions['delete'])) {
            $actions['mx_delete_classifications'] = $actions['delete'];
            unset($actions['delete']);
        }
        return $actions;
    });
    add_filter('handle_bulk_actions-edit-' . $taxonomy, function ($location, $action, $ids) use ($taxonomy) {
        if ($action !== 'mx_delete_classifications') {
            return $location;
        }
        try {
            $plan = classification_delete_plan($taxonomy, $ids);
        } catch (\RuntimeException $error) {
            wp_die(esc_html($error->getMessage()), 'Exclusão não concluída', ['response' => 409, 'back_link' => true]);
        }
        if ($plan['materials'] || $plan['models']) {
            return classification_confirmation_url($taxonomy, $plan['ids']);
        }
        $result = ['mx_deleted' => 0, 'mx_protected' => $plan['protected'], 'mx_blocked' => 0, 'mx_failed' => 0];
        foreach (array_keys($plan['names']) as $id) {
            if (!$id || !current_user_can('delete_term', $id) || !term_exists($id, $taxonomy)) {
                $result['mx_failed']++;
            } elseif (classification_deletion_block($id, $taxonomy)) {
                $result['mx_blocked']++;
            } elseif (wp_delete_term($id, $taxonomy) === true) {
                $result['mx_deleted']++;
            } else {
                $result['mx_failed']++;
            }
        }
        return classification_list_url($taxonomy, $result);
    }, 10, 3);
}

add_action('admin_notices', function () {
    $screen = get_current_screen();
    if (!$screen || !in_array($screen->taxonomy, [CATEGORY, MAKER, MODEL], true)) {
        return;
    }
    $deleted = absint($_GET['mx_deleted'] ?? 0);
    $reclassified = absint($_GET['mx_reclassified'] ?? 0);
    $protected = absint($_GET['mx_protected'] ?? 0);
    $blocked = absint($_GET['mx_blocked'] ?? 0);
    $failed = absint($_GET['mx_failed'] ?? 0);
    if ($deleted) {
        printf('<div class="notice notice-success"><p>Classificações excluídas: %d. Materiais reclassificados: %d.</p></div>', $deleted, $reclassified);
    }
    if ($protected) {
        echo '<div class="notice notice-warning"><p>Outros foi preservada por ser a especialidade padrão para materiais reclassificados.</p></div>';
    }
    if ($blocked) {
        $message = 'Reclassifique os materiais vinculados, incluindo rascunhos e itens na lixeira.';
        if ($screen->taxonomy === MAKER) {
            $message .= ' Reatribua também os modelos vinculados.';
        }
        printf('<div class="notice notice-warning"><p>Classificações preservadas por terem vínculos: %d. %s</p></div>', $blocked, esc_html($message));
    }
    if ($failed) {
        printf('<div class="notice notice-error"><p>Classificações que não puderam ser excluídas: %d.</p></div>', $failed);
    }
});

require_once __DIR__ . '/admin-pages.php';
require_once __DIR__ . '/classification-delete.php';
