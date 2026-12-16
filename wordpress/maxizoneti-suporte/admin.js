/* global jQuery, wp */
jQuery(function ($) {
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
