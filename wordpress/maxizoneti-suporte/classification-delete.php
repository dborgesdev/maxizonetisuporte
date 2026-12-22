<?php
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

function default_classification_category() {
    return get_term_by('slug', 'outros', CATEGORY) ?: get_term_by('name', 'Outros', CATEGORY);
}

function classification_lock_name() {
    global $wpdb;
    return 'mx_classification_' . md5($wpdb->prefix);
}

function classification_editor_lock() {
    global $wpdb;
    static $locked = false;
    if (!$locked) {
        $name = classification_lock_name();
        $locked = (int) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 3)', $name)) === 1;
        if ($locked) {
            add_action('shutdown', function () use ($wpdb, $name) {
                $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $name));
            });
        }
    }
    return $locked;
}

function classification_delete_plan($taxonomy, array $ids) {
    global $wpdb;
    if (!in_array($taxonomy, [CATEGORY, MAKER, MODEL], true) || !current_user_can(CAP) || !$ids) {
        throw new \RuntimeException('Você não tem permissão para excluir essas classificações.');
    }
    if (array_filter($ids, function ($id) { return !is_scalar($id) || !ctype_digit((string) $id) || (int) $id < 1; })) {
        throw new \RuntimeException('A seleção contém uma classificação inválida.');
    }
    $ids = array_values(array_unique(array_map('intval', $ids)));
    sort($ids);
    $destination = $taxonomy === CATEGORY ? default_classification_category() : false;
    $names = [];
    $protected = 0;
    foreach ($ids as $id) {
        $term = get_term($id, $taxonomy);
        if (!$term || is_wp_error($term) || !current_user_can('delete_term', $id)) {
            throw new \RuntimeException('Uma classificação deixou de estar disponível. Selecione os itens novamente.');
        }
        if ($destination && $id === $destination->term_id) {
            $protected++;
        } else {
            $names[$id] = $term->name;
        }
    }
    $models = [];
    if ($taxonomy === MAKER && $names) {
        $models = get_terms([
            'taxonomy' => MODEL, 'hide_empty' => false, 'fields' => 'ids', 'orderby' => 'term_id', 'cache_results' => false,
            'meta_query' => [['key' => 'mx_maker', 'value' => array_keys($names), 'compare' => 'IN']],
        ]);
        if (is_wp_error($models) || $wpdb->last_error) {
            throw new \RuntimeException('Não foi possível verificar os modelos vinculados.');
        }
        foreach ($models as $id) {
            if (!current_user_can('delete_term', $id)) {
                throw new \RuntimeException('Você não tem permissão para excluir um dos modelos vinculados.');
            }
        }
    }
    $scope = [$taxonomy => array_keys($names)];
    if ($models) {
        $scope[MODEL] = array_map('intval', $models);
    }
    $materials = [];
    foreach ($scope as $type => $terms) {
        if (!$terms) {
            continue;
        }
        $placeholders = implode(',', array_fill(0, count($terms), '%d'));
        $rows = $wpdb->get_results($wpdb->prepare(
            "SELECT p.ID, tt.term_id, p.menu_order FROM {$wpdb->posts} p
             INNER JOIN {$wpdb->term_relationships} tr ON tr.object_id = p.ID
             INNER JOIN {$wpdb->term_taxonomy} tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
             WHERE p.post_type = %s AND tt.taxonomy = %s AND tt.term_id IN ($placeholders)
             ORDER BY p.menu_order, p.ID, tt.term_id",
            array_merge([POST_TYPE, $type], $terms)
        ));
        if ($wpdb->last_error) {
            throw new \RuntimeException('Não foi possível verificar os materiais vinculados.');
        }
        if ($type === CATEGORY) {
            $orders = [];
            foreach ($terms as $id) {
                $orders[$id] = (int) get_term_meta($id, 'mx_order', true);
            }
            usort($rows, function ($a, $b) use ($orders) {
                return [$orders[$a->term_id], (int) $a->term_id, (int) $a->menu_order, (int) $a->ID]
                    <=> [$orders[$b->term_id], (int) $b->term_id, (int) $b->menu_order, (int) $b->ID];
            });
        }
        foreach ($rows as $row) {
            if (!current_user_can('edit_post', (int) $row->ID)) {
                throw new \RuntimeException('Você não tem permissão para reclassificar um dos materiais vinculados.');
            }
            $materials[(int) $row->ID][$type][] = (int) $row->term_id;
        }
    }
    return [
        'taxonomy' => $taxonomy, 'ids' => $ids, 'names' => $names, 'models' => array_map('intval', $models),
        'destination' => $destination ? (int) $destination->term_id : 0,
        'destinationName' => $destination ? $destination->name : 'Outros',
        'protected' => $protected, 'materials' => $materials,
    ];
}

function classification_plan_nonce(array $plan) {
    return 'mx_reclassify_' . hash('sha256', wp_json_encode($plan));
}

function classification_terms($post, $taxonomy) {
    global $wpdb;
    $terms = $wpdb->get_col($wpdb->prepare(
        "SELECT tt.term_id FROM {$wpdb->term_relationships} tr
         INNER JOIN {$wpdb->term_taxonomy} tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
         WHERE tr.object_id = %d AND tt.taxonomy = %s ORDER BY tt.term_id",
        $post, $taxonomy
    ));
    if ($wpdb->last_error) {
        throw new \RuntimeException('Não foi possível verificar a reclassificação.');
    }
    return array_map('intval', $terms);
}

function update_classification_terms($post, $taxonomy, array $terms) {
    global $wpdb;
    sort($terms);
    $result = wp_set_object_terms($post, $terms, $taxonomy);
    if (is_wp_error($result) || $wpdb->last_error || classification_terms($post, $taxonomy) !== $terms) {
        throw new \RuntimeException('Não foi possível salvar a reclassificação de um dos materiais.');
    }
}

function apply_classification_plan(array $plan) {
    global $wpdb;
    $taxonomy = $plan['taxonomy'];
    $tables = [$wpdb->posts, $wpdb->terms, $wpdb->term_taxonomy, $wpdb->term_relationships, $wpdb->termmeta];
    $engines = $wpdb->get_col($wpdb->prepare(
        'SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (%s,%s,%s,%s,%s)',
        $tables
    ));
    if (count($engines) !== count($tables) || array_diff($engines, ['InnoDB'])) {
        throw new \RuntimeException('A reclassificação exige tabelas InnoDB para que a operação possa ser revertida.');
    }
    $lock = classification_lock_name();
    if ((int) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 3)', $lock)) !== 1) {
        throw new \RuntimeException('Outra reclassificação está em andamento. Tente novamente.');
    }
    $dest = $plan['destination'];
    $post_ids = array_keys($plan['materials']);
    $term_ids = array_merge($plan['ids'], $plan['models']);
    try {
        if ($wpdb->query('START TRANSACTION') === false) {
            throw new \RuntimeException('Não foi possível iniciar a reclassificação.');
        }
        // Bloqueie a faixa das taxonomias e os vínculos existentes durante a alteração.
        $tt = $wpdb->get_col($wpdb->prepare(
            "SELECT term_taxonomy_id FROM {$wpdb->term_taxonomy} WHERE taxonomy IN (%s,%s,%s) FOR UPDATE",
            CATEGORY, MAKER, MODEL
        ));
        if ($wpdb->last_error) {
            throw new \RuntimeException('Não foi possível bloquear as classificações durante a reclassificação.');
        }
        if ($tt) {
            $slots = implode(',', array_fill(0, count($tt), '%d'));
            $wpdb->get_col($wpdb->prepare(
                "SELECT object_id FROM {$wpdb->term_relationships} WHERE term_taxonomy_id IN ($slots) FOR UPDATE",
                $tt
            ));
            if ($wpdb->last_error) {
                throw new \RuntimeException('Não foi possível bloquear os vínculos durante a reclassificação.');
            }
        }
        if (classification_delete_plan($taxonomy, $plan['ids']) !== $plan) {
            throw new \RuntimeException('Os vínculos mudaram. Abra a confirmação novamente para revisar o impacto.');
        }
        if ($taxonomy === CATEGORY && $post_ids && !$dest) {
            $created = wp_insert_term('Outros', CATEGORY, ['slug' => 'outros']);
            if (is_wp_error($created)) {
                throw new \RuntimeException('Não foi possível criar a especialidade Outros.');
            }
            $dest = (int) $created['term_id'];
        }
        $position = 0;
        if ($taxonomy === CATEGORY && $post_ids) {
            $term_ids[] = $dest;
            $position = (int) $wpdb->get_var($wpdb->prepare(
                "SELECT COALESCE(MAX(p.menu_order), -1) + 1 FROM {$wpdb->posts} p
                 INNER JOIN {$wpdb->term_relationships} tr ON tr.object_id = p.ID
                 INNER JOIN {$wpdb->term_taxonomy} tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
                 WHERE tt.term_id = %d AND tt.taxonomy = %s AND p.post_type = %s",
                $dest, CATEGORY, POST_TYPE
            ));
            if ($wpdb->last_error) {
                throw new \RuntimeException('Não foi possível verificar a ordenação da especialidade de destino.');
            }
        }
        foreach ($plan['materials'] as $post => $links) {
            if ($taxonomy === CATEGORY) {
                $already_at_destination = in_array($dest, classification_terms($post, CATEGORY), true);
                update_classification_terms($post, CATEGORY, [$dest]);
                if (!$already_at_destination && $wpdb->update($wpdb->posts, ['menu_order' => $position++], ['ID' => $post], ['%d'], ['%d']) === false) {
                    throw new \RuntimeException('Não foi possível preservar a ordenação dos materiais.');
                }
            } else {
                if (isset($links[MAKER])) {
                    update_classification_terms($post, MAKER, []);
                }
                $current = classification_terms($post, MODEL);
                $remaining = isset($links[MAKER]) ? [] : array_values(array_diff($current, $links[MODEL] ?? []));
                $term_ids = array_merge($term_ids, $current);
                update_classification_terms($post, MODEL, $remaining);
            }
        }
        $deletions = array_fill_keys($plan['models'], MODEL) + array_fill_keys(array_keys($plan['names']), $taxonomy);
        foreach ($deletions as $id => $type) {
            if (classification_deletion_block($id, $type)
                || wp_delete_term($id, $type) !== true
                || $wpdb->get_var($wpdb->prepare(
                    "SELECT 1 FROM {$wpdb->term_taxonomy} WHERE term_id = %d AND taxonomy = %s",
                    $id, $type
                )) || $wpdb->last_error) {
                throw new \RuntimeException('Não foi possível excluir uma das classificações selecionadas.');
            }
        }
        if ($wpdb->query('COMMIT') === false) {
            throw new \RuntimeException('Não foi possível confirmar a reclassificação.');
        }
        return ['mx_deleted' => count($deletions), 'mx_reclassified' => count($post_ids), 'mx_protected' => $plan['protected']];
    } catch (\Throwable $error) {
        $wpdb->query('ROLLBACK');
        throw $error;
    } finally {
        foreach (array_unique($term_ids) as $id) {
            wp_cache_delete($id, 'term_meta');
        }
        clean_term_cache(array_unique($term_ids), '', false);
        clean_object_term_cache($post_ids, POST_TYPE);
        foreach ($post_ids as $id) {
            clean_post_cache($id);
        }
        $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $lock));
    }
}

function classification_list_url($taxonomy, array $result = []) {
    return add_query_arg($result + ['taxonomy' => $taxonomy, 'post_type' => POST_TYPE], admin_url('edit-tags.php'));
}

function classification_confirmation_url($taxonomy, array $ids) {
    return add_query_arg([
        'action' => 'mx_confirm_classification_delete', 'taxonomy' => $taxonomy, 'ids' => implode(',', $ids),
        '_wpnonce' => wp_create_nonce('mx_confirm_classification_delete'),
    ], admin_url('admin-post.php'));
}

add_action('admin_post_mx_confirm_classification_delete', function () {
    check_admin_referer('mx_confirm_classification_delete');
    $taxonomy = sanitize_key($_REQUEST['taxonomy'] ?? '');
    $ids = explode(',', sanitize_text_field(wp_unslash($_REQUEST['ids'] ?? '')));
    try {
        $plan = classification_delete_plan($taxonomy, $ids);
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
            if (!wp_verify_nonce(posted('mx_plan_nonce'), classification_plan_nonce($plan))) {
                throw new \RuntimeException('Os vínculos mudaram. Volte à lista e revise a confirmação.');
            }
            wp_safe_redirect(classification_list_url($taxonomy, apply_classification_plan($plan)));
            exit;
        }
    } catch (\RuntimeException $error) {
        wp_die(esc_html($error->getMessage()), 'Exclusão não concluída', ['response' => 409, 'back_link' => true]);
    } catch (\Throwable $error) {
        wp_die('A operação não foi concluída. As alterações foram revertidas.', 'Exclusão não concluída', ['response' => 500, 'back_link' => true]);
    }
    $GLOBALS['hook_suffix'] = 'mx-confirm-classification-delete';
    set_current_screen('mx-confirm-classification-delete');
    iframe_header('Excluir classificações');
    echo '<div class="wrap"><h1>Excluir classificações</h1>';
    if ($plan['protected']) {
        echo '<div class="notice notice-warning"><p>Outros é a especialidade padrão que recebe materiais reclassificados e será preservada.</p></div>';
    }
    $cancel = esc_url(classification_list_url($taxonomy));
    if ($plan['names']) {
        printf('<p>Classificações selecionadas para exclusão: %s.</p>', esc_html(implode(', ', $plan['names'])));
        printf('<p>Materiais afetados: <strong>%d</strong>.</p>', count($plan['materials']));
        if ($taxonomy === CATEGORY) {
            printf('<p>Destino dos materiais: <strong>%s</strong>.</p>', esc_html($plan['destinationName']));
        } elseif ($taxonomy === MAKER) {
            printf('<p>Os vínculos com fabricante e modelo passarão a “Não se aplica” nos materiais vinculados ao fabricante. Os vínculos aos modelos excluídos serão removidos dos demais materiais, preservando o fabricante. Modelos do fabricante que também serão excluídos: <strong>%d</strong>.</p>', count($plan['models']));
        } else {
            echo '<p>O modelo passará a “Não se aplica” e o fabricante será preservado.</p>';
        }
        echo '<p>Nenhum material ou arquivo será excluído.</p><form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">';
        wp_nonce_field('mx_confirm_classification_delete');
        wp_nonce_field(classification_plan_nonce($plan), 'mx_plan_nonce', false);
        printf('<input type="hidden" name="action" value="mx_confirm_classification_delete"><input type="hidden" name="taxonomy" value="%s"><input type="hidden" name="ids" value="%s">', esc_attr($taxonomy), esc_attr(implode(',', $plan['ids'])));
        printf('<a class="button" href="%s">Cancelar</a> ', $cancel);
        submit_button('Excluir e reclassificar', 'primary', 'submit', false);
        echo '</form>';
    } else {
        printf('<p><a class="button" href="%s">Voltar à lista</a></p>', $cancel);
    }
    echo '</div>';
    iframe_footer();
});
