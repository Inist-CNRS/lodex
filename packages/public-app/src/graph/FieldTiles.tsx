import classnames from 'classnames';
import type { ElementType } from 'react';

import { getIconComponent } from '@lodex/frontend-common/formats/getFormat';
import type { Field } from '@lodex/frontend-common/fields/types';
import Link from '@lodex/frontend-common/components/Link';
import stylesToClassname from '@lodex/frontend-common/utils/stylesToClassName';
import MixedChartIcon from './MixedChartIcon';

const styles = stylesToClassname(
    {
        container: {
            display: 'flex',
        },
        links: {
            display: 'flex',
            justifyContent: 'flex-start',
            flexWrap: 'wrap',
            // between the tiles only: they start on the left of the page
            gap: 10,
            '@media (min-width: 992px)': {
                gap: 20,
            },
            margin: '20px 0',
        },
        activeLink: {
            color: 'var(--secondary-main)',
            fill: 'var(--secondary-main)',
            ':hover': {
                fill: 'var(--secondary-main)',
                color: 'var(--secondary-main)',
            },
        },
        link: {
            textDecoration: 'none',
            backgroundColor: '#f8f8f8',
            fill: 'var(--primary-main)',
            color: 'var(--primary-main)',
            cursor: 'pointer',
            userSelect: 'none',
            textTransform: 'none',
            ':hover': {
                textDecoration: 'none',
                fill: 'var(--info-main)',
                color: 'var(--info-main)',
            },
            ':focus': {
                textDecoration: 'none',
            },
            ':visited': {
                textDecoration: 'none',
            },
        },
        item: {
            display: 'flex',
            width: 130,
            height: 130,
            flexDirection: 'column',
            textAlign: 'center',
            alignItems: 'center',
            padding: 10,
            justifyContent: 'center',
            userSelect: 'none',
            textTransform: 'none',
            '@media (min-width: 768px)': {
                width: 160,
                height: 160,
            },
            '@media (min-width: 992px)': {
                width: 190,
                height: 190,
            },
        },
        icon: {
            fontSize: '7em',
        },
        label: {
            width: '100%',
        },
    },
    'graph-summary',
);

type FieldTilesProps = {
    fields: Pick<Field, 'name' | 'label' | 'format'>[];
    getLink(name: string): string;
    /** The icon of a field whose format has none, a chart by default */
    getFallbackIcon?(field: Pick<Field, 'format'>): ElementType;
    onClick?(): void;
};

export const FieldTiles = ({
    fields,
    getLink,
    getFallbackIcon = () => MixedChartIcon,
    onClick,
}: FieldTilesProps) => (
    // @ts-expect-error TS2339
    <div className={styles.container}>
        {/*
         // @ts-expect-error TS2339 */}
        <div className={classnames('graph-summary', styles.links)}>
            {fields.map((field) => {
                const Icon = getIconComponent(field) ?? getFallbackIcon(field);
                return (
                    <Link
                        routeAware
                        key={field.name}
                        className={classnames(
                            'graph-link',
                            // @ts-expect-error TS2339
                            styles.link,
                            // @ts-expect-error TS2339
                            styles.item,
                        )}
                        activeClassName={classnames(
                            'active',
                            // @ts-expect-error TS2339
                            styles.activeLink,
                        )}
                        to={getLink(field.name)}
                        onClick={onClick}
                    >
                        {/*
                         // @ts-expect-error TS2339 */}
                        <Icon className={styles.icon} />
                        {/*
                         // @ts-expect-error TS2339 */}
                        <div className={styles.label}>{field.label}</div>
                    </Link>
                );
            })}
        </div>
    </div>
);
