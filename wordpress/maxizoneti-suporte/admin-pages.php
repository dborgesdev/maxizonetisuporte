<?php
namespace Maxizoneti\Support;

defined('ABSPATH') || exit;

add_action('admin_menu', function () {
    $parent = 'edit.php?post_type=' . POST_TYPE;
    add_submenu_page($parent, 'Ordenação do catálogo', 'Ordenação', CAP, 'mx-order', __NAMESPACE__ . '\\order_page');
    add_submenu_page($parent, 'Solicitações de download', 'Solicitações de download', CAP, 'mx-downloads', __NAMESPACE__ . '\\downloads_page');
});
function order_scope($scope, $category) {
    if (in_array($scope, [CATEGORY, MAKER, MODEL], true)) {
        return array_column(terms($scope), 'name', 'id');
    }
    if ($scope !== POST_TYPE || !$category || !term_exists($category, CATEGORY)) {
        return [];
    }
    $query = new \WP_Query([
        'post_type' => POST_TYPE, 'post_status' => ['publish', 'draft', 'pending', 'private', 'future'],
        'tax_query' => [['taxonomy' => CATEGORY, 'field' => 'term_id', 'terms' => $category]],
        'posts_per_page' => -1, 'orderby' => ['menu_order' => 'ASC', 'ID' => 'ASC'],
    ]);
    return wp_list_pluck($query->posts, 'post_title', 'ID');
}

function order_page() {
    if (!current_user_can(CAP)) {
        wp_die('Acesso restrito.');
    }
    $category = absint($_GET['category'] ?? 0);
    $scope = sanitize_key($_GET['scope'] ?? CATEGORY);
    $scopes = [CATEGORY => 'Especialidades', MAKER => 'Fabricantes', MODEL => 'Modelos', POST_TYPE => 'Materiais por especialidade'];
    echo '<div class="wrap"><h1>Ordenação do catálogo</h1>';
    if (isset($_GET['saved'])) {
        echo '<div class="notice notice-success"><p>Ordem salva.</p></div>';
    }
    echo '<nav class="nav-tab-wrapper" aria-label="Grupo de ordenação">';
    foreach ($scopes as $key => $label) {
        printf('<a class="nav-tab %s" href="%s">%s</a>', $scope === $key ? 'nav-tab-active' : '',
            esc_url(add_query_arg(['page' => 'mx-order', 'post_type' => POST_TYPE, 'scope' => $key], admin_url('edit.php'))), esc_html($label));
    }
    echo '</nav>';
    if ($scope === POST_TYPE) {
        echo '<form method="get"><input type="hidden" name="post_type" value="' . esc_attr(POST_TYPE) . '"><input type="hidden" name="page" value="mx-order"><input type="hidden" name="scope" value="' . esc_attr(POST_TYPE) . '"><p><label for="category">Especialidade</label> ';
        term_select('category', CATEGORY, $category, 'Selecione');
        submit_button('Ver materiais', 'secondary', 'submit', false);
        echo '</p></form>';
    }
    $items = order_scope($scope, $category);
    if (!$items) {
        echo '<p>Não há itens nesta lista.</p></div>';
        return;
    }
    echo '<p>Arraste os itens ou use os botões para mudar a posição. Em seguida, salve a ordem.</p>';
    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">';
    wp_nonce_field('mx_save_order');
    printf('<input type="hidden" name="action" value="mx_save_order"><input type="hidden" name="scope" value="%s"><input type="hidden" name="category" value="%d">', esc_attr($scope), $category);
    printf('<input type="hidden" name="revision" value="%s">', esc_attr(hash('sha256', implode(',', array_keys($items)))));
    echo '<ol class="mx-order" aria-label="Itens na ordem atual">';
    foreach ($items as $id => $name) {
        printf('<li draggable="true" style="padding:6px 0"><input type="hidden" name="items[]" value="%d"><button type="button" class="button" data-move="-1" aria-label="%s">↑</button> <button type="button" class="button" data-move="1" aria-label="%s">↓</button> %s</li>',
            $id, esc_attr('Subir ' . $name), esc_attr('Descer ' . $name), esc_html($name));
    }
    echo '</ol><p class="screen-reader-text" aria-live="polite" id="mx-order-status"></p>';
    submit_button('Salvar ordem');
    echo '</form></div>';
}

add_action('admin_post_mx_save_order', function () {
    if (!admin_allowed('mx_save_order')) {
        wp_die('Acesso restrito.', '', ['response' => 403]);
    }
    global $wpdb;
    $scope = sanitize_key(posted('scope'));
    $category = absint(posted('category'));
    $items = array_map('absint', (array) ($_POST['items'] ?? []));
    $lock = 'mx_order_' . md5($wpdb->prefix . $scope . $category);
    if ((int) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 3)', $lock)) !== 1) {
        wp_die('A ordenação está ocupada. Tente novamente.', '', ['response' => 409, 'back_link' => true]);
    }
    $error = '';
    try {
        $current = array_keys(order_scope($scope, $category));
        if (!$items || count($items) !== count($current) || count(array_unique($items)) !== count($items)
            || array_diff($items, $current) || !hash_equals(hash('sha256', implode(',', $current)), posted('revision'))) {
            $error = 'A lista foi alterada. Abra a tela novamente antes de salvar.';
        } else {
            $wpdb->query('START TRANSACTION');
            foreach ($items as $index => $id) {
                if ($scope === POST_TYPE) {
                    $result = $wpdb->update($wpdb->posts, ['menu_order' => $index], ['ID' => $id, 'post_type' => POST_TYPE], ['%d'], ['%d', '%s']);
                } else {
                    $old = get_term_meta($id, 'mx_order', true);
                    $result = (string) $old === (string) $index || update_term_meta($id, 'mx_order', $index);
                }
                if ($result === false) {
                    $error = 'A ordem não pôde ser salva.';
                    break;
                }
            }
            $wpdb->query($error ? 'ROLLBACK' : 'COMMIT');
            foreach ($items as $id) {
                if ($scope === POST_TYPE) {
                    clean_post_cache($id);
                } else {
                    wp_cache_delete($id, 'term_meta');
                }
            }
        }
    } finally {
        $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $lock));
    }
    if ($error) {
        wp_die(esc_html($error), '', ['response' => 409, 'back_link' => true]);
    }
    wp_safe_redirect(add_query_arg(['post_type' => POST_TYPE, 'page' => 'mx-order', 'scope' => $scope, 'category' => $category, 'saved' => 1], admin_url('edit.php')));
    exit;
});

function downloads_page() {
    if (!current_user_can(CAP)) {
        wp_die('Acesso restrito.');
    }
    global $wpdb;
    $table = download_table();
    $columns = ['requested_at' => 'Data e hora', 'material_title' => 'Material', 'name' => 'Nome', 'email' => 'E-mail'];
    $sort = sanitize_key($_GET['sort'] ?? 'requested_at');
    $sort = isset($columns[$sort]) ? $sort : 'requested_at';
    $direction = ($_GET['direction'] ?? '') === 'asc' ? 'ASC' : 'DESC';
    $pages = max(1, (int) ceil((int) $wpdb->get_var("SELECT COUNT(*) FROM $table") / 25));
    $page = min($pages, max(1, absint($_GET['paged'] ?? 1)));
    $results = $wpdb->get_results($wpdb->prepare("SELECT id, material_title, name, email, requested_at FROM $table ORDER BY $sort $direction, id DESC LIMIT %d OFFSET %d", 25, ($page - 1) * 25), ARRAY_A);
    $url = add_query_arg(['post_type' => POST_TYPE, 'page' => 'mx-downloads'], admin_url('edit.php'));
    echo '<div class="wrap"><h1>Solicitações de download</h1><p>Horário de São Paulo. Cada linha representa uma solicitação registrada.</p>';
    if (isset($_GET['deleted'])) {
        echo '<div class="notice notice-success"><p>Registro excluído.</p></div>';
    }
    echo '<table class="widefat striped"><thead><tr>';
    foreach ($columns as $column => $label) {
        printf('<th scope="col"><a href="%s">%s</a></th>',
            esc_url(add_query_arg(['sort' => $column, 'direction' => $sort === $column && $direction === 'ASC' ? 'desc' : 'asc'], $url)),
            esc_html($label));
    }
    echo '<th scope="col">Ações</th></tr></thead><tbody>';
    foreach ($results ?: [] as $row) {
        echo '<tr>';
        foreach (array_keys($columns) as $column) {
            $value = $row[$column];
            if ($column === 'requested_at') {
                $value = (new \DateTimeImmutable($value, new \DateTimeZone('UTC')))->setTimezone(new \DateTimeZone('America/Sao_Paulo'))->format('d/m/Y H:i:s');
            }
            echo '<td>' . esc_html($value) . '</td>';
        }
        echo '<td><form method="post" action="' . esc_url(admin_url('admin-post.php')) . '" onsubmit="return confirm(\'Excluir este registro?\')">';
        wp_nonce_field('mx_delete_download_' . $row['id']);
        printf('<input type="hidden" name="action" value="mx_delete_download"><input type="hidden" name="id" value="%d"><button class="button" type="submit">Excluir</button></form></td></tr>', $row['id']);
    }
    if (!$results) {
        echo '<tr><td colspan="5">Nenhuma solicitação registrada.</td></tr>';
    }
    echo '</tbody></table><p>Página ' . esc_html($page) . ' de ' . esc_html($pages) . '</p>';
    foreach (['Anterior' => $page - 1, 'Próxima' => $page + 1] as $label => $target) {
        if ($target >= 1 && $target <= $pages) {
            printf('<a class="button" href="%s">%s</a> ', esc_url(add_query_arg(['paged' => $target, 'sort' => $sort, 'direction' => strtolower($direction)], $url)), esc_html($label));
        }
    }
    echo '</div>';
}

add_action('admin_post_mx_delete_download', function () {
    $id = absint(posted('id'));
    if (!$id || !admin_allowed('mx_delete_download_' . $id)) {
        wp_die('Acesso restrito.', '', ['response' => 403]);
    }
    global $wpdb;
    if ($wpdb->delete(download_table(), ['id' => $id], ['%d']) === false) {
        wp_die('Não foi possível excluir o registro.', '', ['response' => 500, 'back_link' => true]);
    }
    wp_safe_redirect(add_query_arg(['post_type' => POST_TYPE, 'page' => 'mx-downloads', 'deleted' => 1], admin_url('edit.php')));
    exit;
});
