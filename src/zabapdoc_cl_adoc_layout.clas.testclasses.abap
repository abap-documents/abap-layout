CLASS ltcl_test DEFINITION FINAL FOR TESTING DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    METHODS scenario FOR TESTING.
ENDCLASS.
CLASS ltcl_test IMPLEMENTATION.
  METHOD scenario.
    DATA blocks TYPE zabapdoc_cl_adoc_layout=>ty_blocks.
    DATA temp1 TYPE zabapdoc_cl_adoc_layout=>ty_block.
    CLEAR temp1.
    temp1-kind = 'header'.
    DATA temp4 TYPE string_table.
    CLEAR temp4.
    INSERT `Product` INTO TABLE temp4.
    temp1-cells = temp4.
    APPEND temp1 TO blocks.
    DATA temp2 TYPE zabapdoc_cl_adoc_layout=>ty_block.
    CLEAR temp2.
    temp2-kind = 'row'.
    DATA temp6 TYPE string_table.
    CLEAR temp6.
    INSERT `Chair` INTO TABLE temp6.
    temp2-cells = temp6.
    APPEND temp2 TO blocks.
    cl_abap_unit_assert=>assert_true( zabapdoc_cl_adoc_layout=>valid( blocks ) ).
    DATA temp3 TYPE zabapdoc_cl_adoc_layout=>ty_block.
    CLEAR temp3.
    temp3-kind = 'row'.
    APPEND temp3 TO blocks.
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_layout=>valid( blocks ) ).
  ENDMETHOD.
ENDCLASS.
