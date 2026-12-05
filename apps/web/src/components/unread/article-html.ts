export const prepareArticleHtml = (html: string): string => {
  const document = new DOMParser().parseFromString(html, 'text/html')

  for (const link of document.querySelectorAll('a[href]')) {
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
  }

  for (const image of document.querySelectorAll('img')) {
    image.setAttribute('loading', 'lazy')
    image.setAttribute('decoding', 'async')
    image.setAttribute('referrerpolicy', 'no-referrer')
  }

  for (const table of document.querySelectorAll('table')) {
    const wrapper = document.createElement('div')

    wrapper.className = 'typeset-scroll'
    table.replaceWith(wrapper)
    wrapper.appendChild(table)
  }

  return document.body.innerHTML
}
