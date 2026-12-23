import { HomeComponent as Home } from './Home';
import Loading from '@lodex/frontend-common/components/Loading';
import NoDataset from './NoDataset';
import { PageSearchAndFacets } from './PageSearchAndFacets';
import { render } from './test-utils';
import { shallow } from 'enzyme';

describe('<Home />', () => {
    it('should call preLoadPublication on mount', () => {
        const preLoadPublication = jest.fn();
        const preLoadDatasetPage = jest.fn();
        const preLoadExporters = jest.fn();

        render(
            <Home
                // @ts-expect-error TS2769
                p={{ t: (key) => key }}
                loading
                preLoadPublication={preLoadPublication}
                preLoadDatasetPage={preLoadDatasetPage}
                preLoadExporters={preLoadExporters}
            />,
        );

        expect(preLoadPublication).toHaveBeenCalled();
        expect(preLoadDatasetPage).toHaveBeenCalled();
        expect(preLoadExporters).toHaveBeenCalled();
    });

    it('should render Loading if loading', () => {
        const wrapper = shallow(
            <Home
                // @ts-expect-error TS2769
                p={{ t: (key) => key }}
                loading
                preLoadPublication={() => {}}
                preLoadDatasetPage={() => {}}
                preLoadExporters={() => {}}
            />,
        );

        const loading = wrapper.find(Loading);
        expect(loading).toHaveLength(1);
    });

    it('should render a NoDataset component if no dataset present', () => {
        const wrapper = shallow(
            <Home
                // @ts-expect-error TS2769
                p={{ t: (key) => key }}
                hasPublishedDataset={false}
                preLoadPublication={() => {}}
                preLoadDatasetPage={() => {}}
                preLoadExporters={() => {}}
            />,
        );

        const component = wrapper.find(NoDataset);
        expect(component).toHaveLength(1);
    });

    it.each([
        [true, 1],
        [false, 0],
    ])(
        'should show the search and the facets when the page asks for it: %s',
        (searchAndFacets, expected) => {
            const wrapper = shallow(
                <Home
                    loading={false}
                    hasPublishedDataset
                    page={{
                        _id: 'p1',
                        name: 'Animaux',
                        slug: 'animaux',
                        visible: true,
                        searchAndFacets,
                    }}
                    preLoadPublication={() => {}}
                    preLoadDatasetPage={() => {}}
                    preLoadExporters={() => {}}
                    navigateTo={() => {}}
                />,
            );

            expect(wrapper.find(PageSearchAndFacets)).toHaveLength(expected);
        },
    );
});
