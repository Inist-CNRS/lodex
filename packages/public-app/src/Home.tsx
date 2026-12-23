import { useEffect } from 'react';
import compose from 'recompose/compose';
import { connect } from 'react-redux';
import { push } from 'redux-first-history';
import { Helmet } from 'react-helmet';
import { Card } from '@mui/material';

import type { Page } from '@lodex/common';

import { preLoadPublication as preLoadPublicationAction } from '@lodex/frontend-common/fields/reducer';
import {
    fromFields,
    fromCharacteristic,
} from '@lodex/frontend-common/sharedSelectors';
import Alert from '@lodex/frontend-common/components/Alert';
import { WithFacetsContext } from '@lodex/frontend-common/formats/injectData';
import Loading from '@lodex/frontend-common/components/Loading';
import DatasetCharacteristics from './characteristics/DatasetCharacteristics';
import { PageSummary } from './characteristics/PageSummary';
import NoDataset from './NoDataset';
import { PageSearchAndFacets } from './PageSearchAndFacets';
import getTitle from '@lodex/frontend-common/utils/getTitle';

import { preLoadDatasetPage } from './dataset';
import { preLoadExporters } from './export';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

interface HomeComponentProps {
    error?: string;
    loading: boolean;
    preLoadPublication(...args: unknown[]): unknown;
    preLoadDatasetPage(...args: unknown[]): unknown;
    preLoadExporters(...args: unknown[]): unknown;
    hasPublishedDataset: boolean;
    navigateTo(...args: unknown[]): unknown;
    title?: string;
    description?: string;
    tenant?: string;
    /** The page to show, none for the home */
    page?: Page;
    /** The field to show alone, on a page with the summary layout */
    fieldName?: string;
}

export const HomeComponent = ({
    error,
    loading,
    preLoadPublication,
    preLoadDatasetPage,
    preLoadExporters,
    hasPublishedDataset,
    title,
    description,
    tenant,
    page,
    fieldName,
}: HomeComponentProps) => {
    const { translate } = useTranslate();
    useEffect(() => {
        preLoadPublication();
        preLoadDatasetPage();
        preLoadExporters();
    }, [preLoadPublication, preLoadDatasetPage, preLoadExporters]);

    if (loading) {
        return <Loading>{translate('loading')}</Loading>;
    }

    if (error) {
        return (
            <Card sx={{ marginTop: '0.5rem' }}>
                <Alert>{error}</Alert>
            </Card>
        );
    }

    if (hasPublishedDataset) {
        const content =
            page?.layout === 'summary' ? (
                <PageSummary
                    pageId={page._id}
                    slug={page.slug}
                    fieldName={fieldName}
                />
            ) : (
                <DatasetCharacteristics pageId={page?._id} />
            );
        const withFacets = !!page?.searchAndFacets;

        return (
            <div id="home-page">
                <Helmet>
                    <title>
                        {getTitle(tenant, page?.name || title || 'LODEX')}
                    </title>
                    <meta name="description" content={description || ''} />
                </Helmet>
                <WithFacetsContext.Provider value={withFacets}>
                    <div className="header-dataset-section">
                        {withFacets ? (
                            <PageSearchAndFacets>{content}</PageSearchAndFacets>
                        ) : (
                            content
                        )}
                    </div>
                </WithFacetsContext.Provider>
            </div>
        );
    }

    return <NoDataset />;
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => {
    const characteristics =
        fromCharacteristic.getCharacteristicsAsResource(state);
    const titleKey = fromFields.getDatasetTitleFieldName(state);
    const descriptionKey = fromFields.getDatasetDescriptionFieldName(state);
    const title = titleKey && characteristics[titleKey];
    const description = descriptionKey && characteristics[descriptionKey];

    return {
        error: fromFields.getError(state),
        loading: fromFields.isLoading(state),
        hasPublishedDataset: fromFields.hasPublishedDataset(state),
        title,
        description,
    };
};

const mapDispatchToProps = {
    preLoadPublication: preLoadPublicationAction,
    preLoadDatasetPage,
    preLoadExporters,
    navigateTo: push,
};

export default compose(
    connect(mapStateToProps, mapDispatchToProps),
    // @ts-expect-error TS2345
)(HomeComponent);
