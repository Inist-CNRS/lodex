import { MemoryRouter } from 'react-router-dom';
import { ADMIN_ROLE, PropositionStatus, USER_ROLE } from '@lodex/common';
import { getPredicate } from '@lodex/frontend-common/formats/getFormat';
import { render } from '../test-utils';
import {
    getEditFieldRedirectUrl,
    PropertyComponent,
    type PropertyComponentProps,
} from './index';
// @ts-expect-error TS2322
import { StyleSheetTestUtils } from 'aphrodite';
import { useCanAnnotate } from '../annotation/useCanAnnotate';

jest.mock('../annotation/useCanAnnotate');

jest.mock('react-vega');

jest.mock('@lodex/frontend-common/formats/getFormat', () => {
    const originalModule = jest.requireActual(
        '@lodex/frontend-common/formats/getFormat',
    );
    return {
        __esModule: true,
        ...originalModule,
        getPredicate: jest.fn().mockReturnValue(() => true),
    };
});

jest.mock('../Format', () => ({
    __esModule: true,
    default: () => {
        return <></>;
    },
}));

jest.mock('./CompositeProperty', () => ({
    __esModule: true,
    default: () => {
        return <></>;
    },
}));

jest.mock('./PropertyLinkedFields', () => ({
    __esModule: true,
    default: () => {
        return <></>;
    },
}));

jest.mock('../annotation/CreateAnnotationButton', () => ({
    __esModule: true,
    CreateAnnotationButton: () => <></>,
}));

describe('Property', () => {
    const defaultProps: PropertyComponentProps = {
        className: 'class',
        field: {
            _id: 'abc',
            name: 'field',
            label: 'My label',
            format: {
                name: 'text',
                args: {
                    value: 'formatValue',
                },
            },
            scope: 'graph',
        },
        resource: {
            field: 'value',
        },
        parents: [],
    };

    beforeEach(() => {
        StyleSheetTestUtils.suppressStyleInjection();
        jest.clearAllMocks();
        jest.mocked(getPredicate).mockReturnValue(() => true);
    });

    describe('is admin', () => {
        beforeEach(() => {
            jest.mocked(useCanAnnotate).mockReturnValue(false);
        });
        it('should always render something', () => {
            [null, undefined, '', [], 'value', ['value1', 'value2']].forEach(
                (value) => {
                    const screen = render(
                        <PropertyComponent
                            {...defaultProps}
                            resource={{ field: value }}
                        />,
                        {
                            initialState: {
                                resource: {
                                    resource: {
                                        contributions: [
                                            {
                                                fieldName: 'field',
                                                status: PropositionStatus.VALIDATED,
                                            },
                                        ],
                                    },
                                },
                                user: {
                                    role: ADMIN_ROLE,
                                },
                            },
                        },
                    );
                    expect(
                        screen.getAllByText('My label')[0],
                    ).toBeInTheDocument();
                },
            );
        });
    });

    it.each([
        ['dataset', true],
        ['page', false],
    ])(
        'should link a cloned chart of the scope %s to its graph: %s',
        (scope, linked) => {
            jest.mocked(useCanAnnotate).mockReturnValue(false);
            const { container } = render(
                <MemoryRouter>
                    <PropertyComponent
                        {...defaultProps}
                        field={{
                            ...defaultProps.field,
                            scope,
                            format: {
                                name: 'fieldClone',
                                args: { value: 'field' },
                            },
                        }}
                    />
                </MemoryRouter>,
            );
            expect(!!container.querySelector('a[href="/graph/field"]')).toBe(
                linked,
            );
        },
    );

    describe('is not admin', () => {
        beforeEach(() => {
            jest.mocked(useCanAnnotate).mockReturnValue(false);
        });

        it('should render nothing if resource[field.name] is null', () => {
            const screen = render(
                <PropertyComponent
                    {...defaultProps}
                    resource={{ field: null }}
                />,
                {
                    initialState: {
                        resource: {
                            resource: {
                                contributions: [
                                    {
                                        fieldName: 'field',
                                        status: PropositionStatus.VALIDATED,
                                    },
                                ],
                            },
                        },
                        user: {
                            role: USER_ROLE,
                        },
                    },
                },
            );

            expect(screen.queryByText('My Label')).not.toBeInTheDocument();
        });

        it('should render nothing if resource[field.name] is undefined', () => {
            const screen = render(
                <PropertyComponent {...defaultProps} resource={{}} />,
                {
                    initialState: {
                        resource: {
                            resource: {
                                contributions: [
                                    {
                                        fieldName: 'field',
                                        status: PropositionStatus.VALIDATED,
                                    },
                                ],
                            },
                        },
                        user: {
                            role: USER_ROLE,
                        },
                    },
                },
            );

            expect(screen.queryByText('My Label')).not.toBeInTheDocument();
        });

        it('should render nothing if resource[field.name] is an empty string', () => {
            const screen = render(
                <PropertyComponent
                    {...defaultProps}
                    resource={{ field: '' }}
                />,
                {
                    initialState: {
                        resource: {
                            resource: {
                                contributions: [
                                    {
                                        fieldName: 'field',
                                        status: PropositionStatus.VALIDATED,
                                    },
                                ],
                            },
                        },
                        user: {
                            role: USER_ROLE,
                        },
                    },
                },
            );

            expect(screen.queryByText('My Label')).not.toBeInTheDocument();
        });

        it('should render nothing if resource[field.name] is an empty array', () => {
            const screen = render(
                <PropertyComponent
                    {...defaultProps}
                    resource={{ field: [] }}
                />,
                {
                    initialState: {
                        resource: {
                            resource: {
                                contributions: [
                                    {
                                        fieldName: 'field',
                                        status: PropositionStatus.VALIDATED,
                                    },
                                ],
                            },
                        },
                        user: {
                            role: USER_ROLE,
                        },
                    },
                },
            );

            expect(screen.queryByText('My Label')).not.toBeInTheDocument();
        });

        it('should render nothing if fieldStatus is rejected', () => {
            const screen = render(<PropertyComponent {...defaultProps} />, {
                initialState: {
                    resource: {
                        resource: {
                            contributions: [
                                {
                                    fieldName: 'field',
                                    status: PropositionStatus.REJECTED,
                                },
                            ],
                        },
                    },
                    user: {
                        role: USER_ROLE,
                    },
                },
            });

            expect(screen.queryByText('My Label')).not.toBeInTheDocument();
        });

        it('should render nothing if predicate is false', () => {
            (getPredicate as jest.Mock).mockReturnValue(() => false);
            const screen = render(<PropertyComponent {...defaultProps} />, {
                initialState: {
                    resource: {
                        resource: {
                            contributions: [
                                {
                                    fieldName: 'field',
                                    status: PropositionStatus.VALIDATED,
                                },
                            ],
                        },
                    },
                    user: {
                        role: USER_ROLE,
                    },
                },
            });

            expect(screen.queryByText('My Label')).not.toBeInTheDocument();
        });

        it('should render something if resource[field.name] is a value', () => {
            const screen = render(
                <PropertyComponent
                    {...defaultProps}
                    resource={{ field: 'value' }}
                />,
                {
                    initialState: {
                        resource: {
                            resource: {
                                contributions: [
                                    {
                                        fieldName: 'field',
                                        status: PropositionStatus.VALIDATED,
                                    },
                                ],
                            },
                        },
                        user: {
                            role: USER_ROLE,
                        },
                    },
                },
            );

            expect(screen.getByText('My label')).toBeInTheDocument();
        });

        // the themes hide the border of an empty label with :empty
        it('should keep an empty label empty', () => {
            // the store keeps the user of the admin tests in localStorage
            localStorage.clear();
            const screen = render(
                <PropertyComponent
                    {...defaultProps}
                    field={{ ...defaultProps.field, label: '' }}
                    resource={{ field: 'value' }}
                />,
                { initialState: { user: { role: USER_ROLE } } },
            );

            expect(
                screen.container.querySelector('span.property_label'),
            ).toBeEmptyDOMElement();
        });

        it('should render something if resource[field.name] and field format is list is a list of value', () => {
            const screen = render(
                <PropertyComponent
                    {...defaultProps}
                    field={{
                        _id: 'abc',
                        name: 'field',
                        label: 'My label with list',
                        format: {
                            name: 'list',
                        },
                    }}
                    resource={{ field: ['value1', 'value2'] }}
                />,
                {
                    initialState: {
                        resource: {
                            resource: {
                                contributions: [
                                    {
                                        fieldName: 'field',
                                        status: PropositionStatus.VALIDATED,
                                    },
                                ],
                            },
                        },
                        user: {
                            role: USER_ROLE,
                        },
                    },
                },
            );

            expect(screen.getByText('My label with list')).toBeInTheDocument();
        });
    });

    describe('can annotate', () => {
        beforeEach(() => {
            jest.mocked(useCanAnnotate).mockReturnValue(true);
        });
        it('should always render something value', () => {
            [null, undefined, '', [], 'value', ['value1', 'value2']].forEach(
                (value) => {
                    const screen = render(
                        <PropertyComponent
                            {...defaultProps}
                            resource={{ field: value }}
                        />,
                        {
                            initialState: {
                                resource: {
                                    resource: {
                                        contributions: [
                                            {
                                                fieldName: 'field',
                                                status: PropositionStatus.VALIDATED,
                                            },
                                        ],
                                    },
                                },
                                user: {
                                    role: USER_ROLE,
                                },
                            },
                        },
                    );
                    expect(
                        screen.getAllByText('My label')[0],
                    ).toBeInTheDocument();
                },
            );
        });
    });

    it.each([
        [
            'page',
            { pageId: 'p1' },
            '/instance/default/admin#/display/pages/p1/edit/abcd',
        ],
        [
            'document',
            { subresourceId: 's1' },
            '/instance/default/admin#/display/document/subresource/s1/edit/abcd',
        ],
        [
            'document',
            {},
            '/instance/default/admin#/display/document/main/edit/abcd',
        ],
    ])('should edit a field of the scope %s %j', (scope, owner, url) => {
        expect(getEditFieldRedirectUrl('abcd', scope, owner)).toBe(url);
    });
});
