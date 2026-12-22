/* global jQuery, wp, ajaxurl */
jQuery(function ($) {
  $(document).on('ajaxComplete', function (_event, xhr) {
    const message = xhr.responseJSON?.data?.mxClassificationDeletion
    if (typeof message !== 'string') return
    $('#ajax-response').empty().append($('<div class="notice notice-error" role="alert">').append($('<p>').text(message)))
  })

  $('.mx-media').on('click', function () {
    const button = $(this)
    const field = $('#' + button.data('input'))
    const mime = button.data('mime') || ({ pdf: 'application/pdf', image: 'image' }[$('#mx_type').val()])
    const frame = wp.media({ title: 'Selecionar arquivo', multiple: false, library: mime ? { type: mime } : {} })
    frame.on('select', function () { field.val(frame.state().get('selection').first().get('id')) })
    frame.open()
  })
  const maker = $('#mx_maker')
  const model = $('#mx_model')
  function refreshModels() {
    model.find('option[value!=""]').each(function () {
      const option = $(this)
      const available = String(option.data('maker')) === maker.val()
      option.prop('hidden', !available).prop('disabled', !available)
    })
    if (model.find(':selected').prop('disabled')) model.val('')
  }
  maker.on('change', refreshModels)
  refreshModels()

  $('.mx-quick-toggle').on('click', function () {
    const button = $(this)
    const panel = $('#' + button.attr('aria-controls'))
    const opening = panel.prop('hidden')
    panel.prop('hidden', !opening)
    button.attr('aria-expanded', String(opening))
    if (opening) panel.find('input').trigger('focus')
  })
  $('.mx-quick-term').each(function () {
    const panel = $(this)
    const id = panel.data('select')
    const select = $('#' + id)
    const toggle = $('[aria-controls="' + panel.attr('id') + '"]')
    const input = panel.find('input')
    const save = panel.find('.mx-quick-save')
    const feedback = $('#' + id + '-feedback')
    const close = () => {
      panel.prop('hidden', true)
      toggle.attr('aria-expanded', 'false').trigger('focus')
    }
    panel.find('.mx-quick-cancel').on('click', close)
    input.on('keydown', event => {
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault()
        if (event.key === 'Enter') save.trigger('click')
        else close()
      }
    })
    save.on('click', function () {
      if (save.prop('disabled')) return
      const name = input.val().trim()
      const manufacturer = maker.val()
      if (!name || (id === 'mx_model' && !manufacturer)) {
        feedback.text(name ? 'Selecione o fabricante antes de cadastrar o modelo.' : 'Informe o nome da classificação.')
        return
      }
      save.prop('disabled', true)
      feedback.text('Cadastrando…')
      $.ajax({
        url: ajaxurl,
        method: 'POST',
        dataType: 'json',
        timeout: 15000,
        data: { action: 'mx_create_classification', nonce: $('#mx_material_nonce').val(), taxonomy: panel.data('taxonomy'), name, manufacturer },
      }).done(({ data }) => {
        if (!select.find('option').filter((_, option) => option.value === String(data.id)).length) {
          select.append($('<option>').val(data.id).text(data.name).attr('data-maker', data.manufacturerId || ''))
        }
        const canSelect = id !== 'mx_model' || maker.val() === manufacturer
        if (canSelect) select.val(String(data.id)).trigger('change')
        refreshModels()
        feedback.text(canSelect ? 'Classificação cadastrada e selecionada.' : 'Modelo cadastrado no fabricante selecionado no início da operação.')
        input.val('')
        if (!panel.prop('hidden')) close()
      }).fail(xhr => {
        feedback.text(xhr.responseJSON?.data?.message || 'Não foi possível confirmar o cadastro. Tente novamente.')
      }).always(() => save.prop('disabled', false))
    })
  })

  const featured = $('#mx_featured_image')
  const featuredPreview = $('#mx_featured_preview')
  const featuredPick = $('#mx_featured_pick')
  const featuredRemove = $('#mx_featured_remove')
  const featuredStatus = $('#mx_featured_status')
  featuredPick.on('click', function () {
    const frame = wp.media({ title: 'Selecionar imagem destacada', button: { text: 'Usar esta imagem' }, multiple: false, library: { type: 'image' } })
    frame.on('select', function () {
      const attachment = frame.state().get('selection').first().toJSON()
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(attachment.mime)) {
        featuredStatus.text('Selecione uma imagem JPEG, PNG, WebP, GIF ou AVIF.')
        return
      }
      featured.val(attachment.id)
      featuredPreview.empty().append($('<img>', {
        alt: '', src: attachment.sizes?.medium?.url || attachment.url,
      }).css({ maxWidth: '100%', height: 'auto' }))
      featuredPick.text('Substituir imagem')
      featuredRemove.prop('hidden', false)
      featuredStatus.text('Imagem selecionada. Salve o material para aplicar.')
    })
    frame.open()
  })
  featuredRemove.on('click', function () {
    featured.val('0')
    featuredPreview.empty()
    featuredRemove.prop('hidden', true)
    featuredPick.text('Selecionar imagem').trigger('focus')
    featuredStatus.text('Imagem removida. Salve o material para aplicar.')
  })

  const type = $('#mx_type')
  function refreshType() {
    $('#mx_file_row').prop('hidden', type.val() === 'video')
    $('#mx_youtube_row').prop('hidden', type.val() !== 'video')
  }
  type.on('change', refreshType)
  refreshType()
  const list = document.querySelector('.mx-order')
  if (!list) return
  const status = document.getElementById('mx-order-status')
  const announce = item => { status.textContent = 'Item na posição ' + ([...list.children].indexOf(item) + 1) }
  let dragged
  list.addEventListener('dragstart', event => {
    dragged = event.target.closest('li')
    if (dragged && event.dataTransfer) event.dataTransfer.setData('text/plain', dragged.querySelector('input').value)
  })
  list.addEventListener('dragover', event => { if (dragged) event.preventDefault() })
  list.addEventListener('dragend', () => { dragged = undefined })
  list.addEventListener('drop', event => {
    const target = event.target.closest('li')
    if (!dragged || !target || target === dragged) return
    event.preventDefault()
    const bounds = target.getBoundingClientRect()
    if (event.clientY > bounds.top + bounds.height / 2) target.after(dragged)
    else target.before(dragged)
    announce(dragged)
  })
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-move]')
    if (!button) return
    const item = button.closest('li')
    if (button.dataset.move === '-1' && item.previousElementSibling) item.previousElementSibling.before(item)
    if (button.dataset.move === '1' && item.nextElementSibling) item.nextElementSibling.after(item)
    button.focus()
    announce(item)
  })
})
