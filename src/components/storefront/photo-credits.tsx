import { catalogPhotos } from '@/commerce/photos';
import { Crumb } from './chrome';

export function PhotoCredits() {
  return (
    <div className="wrap inner-page narrow">
      <Crumb>Crédits photos</Crumb>
      <h1>Crédits photos</h1>
      <p>
        Les photos d’illustration peuvent présenter une saison ou une version
        différente de la fiche de démonstration.
      </p>
      <ul className="stack credit-list">
        {catalogPhotos.map((photo) => (
          <li className="panel stack" key={photo.id} id={'photo-' + photo.id}>
            <h2>{photo.title}</h2>
            <p>
              {photo.credit}
              {photo.notes && ' · ' + photo.notes}
            </p>
            {photo.sourceUrl && (
              <div className="admin-actions">
                <a className="text-link" href={photo.sourceUrl}>
                  Photo originale
                </a>
                <a className="text-link" href={photo.licenseUrl}>
                  {photo.license}
                </a>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
