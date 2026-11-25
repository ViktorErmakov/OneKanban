import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import isInternalUrl from '@docusaurus/isInternalUrl';
import IconExternalLink from '@theme/Icon/ExternalLink';
import './styles.css';

const logos = {
  'https://enterprisehub.dev': 'img/logos/news.png',
  'https://t.me/Ones_News': 'img/logos/telegram.png',
  'https://github.com/ViktorErmakov/OneSniffer': 'img/logos/onesniffer.png',
  'https://github.com/ViktorErmakov/Conversion-3-Plus': 'img/logos/conversion.png',
};

export default function FooterLinkItem({item}) {
  const {to, href, label, prependBaseUrlToHref, className, ...props} = item;
  const toUrl = useBaseUrl(to);
  const normalizedHref = useBaseUrl(href, {forcePrependBaseUrl: true});
  const logo = href ? logos[href] : undefined;
  const logoSrc = useBaseUrl(logo || '/img/logos/news.png');
  return (
    <Link
      className={clsx('footer__link-item', className, logo && 'footer-tool-link')}
      {...(href
        ? {
            href: prependBaseUrlToHref ? normalizedHref : href,
          }
        : {
            to: toUrl,
          })}
      {...props}>
      {logo ? (
        <img className="footer-tool-mark" src={logoSrc} alt="" width="18" height="18" />
      ) : null}
      {label}
      {href && !isInternalUrl(href) && <IconExternalLink />}
    </Link>
  );
}
