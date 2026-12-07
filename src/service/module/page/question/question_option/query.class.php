<?php
/**
 * query.class.php
 * 
 * @author Patrick Emond <emondpd@mcmaster.ca>
 */

namespace pine\service\module\page\question\question_option;
use cenozo\lib, cenozo\log, pine\util;

class query extends \cenozo\service\query
{
  /**
   * Extend parent method
   */
  protected function get_record_list()
  {
    $respondent_class_name = lib::get_class_name( 'database\respondent' );

    $list = parent::get_record_list();

    // setup the expression manager using the qnaire, answers and attributes
    $db_question = $this->get_parent_record();
    $db_qnaire = $db_question->get_qnaire();
    $answers = $this->get_argument( 'answers', NULL );
    if( is_string( $answers ) ) $answers = util::json_decode( $answers );
    $answers = is_object( $answers ) ? (array) $answers : NULL;
    $attributes = $this->get_argument( 'attributes', NULL );
    if( is_string( $attributes ) ) $attributes = util::json_decode( $attributes );
    $attributes = is_object( $attributes ) ? (array) $attributes : NULL;
    $expression_manager = lib::create( 'business\expression_manager', $db_qnaire, $answers, $attributes );

    $decoded_value = (
      !is_null( $answers ) && array_key_exists( $db_question->name, $answers ) ?
      $answers[$db_question->name] :
      NULL
    );

    foreach( $list as $index => $record )
    {
      $expression_manager->process_hidden_text( $record );
      $processing = '';

      try
      {
        // convert minimum answers that aren't in a date format
        if(
          array_key_exists( 'minimum', $record ) &&
          !is_null( $record['minimum'] ) &&
          !preg_match( '/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/', $record['minimum'] )
        ) {
          $processing = 'minimum';
          $list[$index]['minimum'] = $expression_manager->compile(
            $record['minimum'],
            lib::create( 'database\question_option', $record['id'] )
          );
        }

        // convert maximum answers that aren't in a date format
        if(
          array_key_exists( 'maximum', $record ) &&
          !is_null( $record['maximum'] ) &&
          !preg_match( '/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/', $record['maximum'] )
        ) {
          $processing = 'maximum';
          $list[$index]['maximum'] = $expression_manager->compile(
            $record['maximum'],
            lib::create( 'database\question_option', $record['id'] )
          );
        }

        if( array_key_exists( 'prompts', $record ) )
        {
          $processing = 'prompts';
          $list[$index]['prompts'] = $db_qnaire->compile_description( $record['prompts'] );
        }

        if( array_key_exists( 'popups', $record ) )
        {
          $processing = 'popups';
          $list[$index]['popups'] = $db_qnaire->compile_description( $record['popups'] );
        }
      }
      catch( \cenozo\exception\runtime $e )
      {
        // when in debug mode display the compile error details
        if( $db_qnaire->debug )
        {
          $db_question_option = lib::create( 'database\question_option', $record['id'] );
          $db_page = $db_question->get_page();
          $db_module = $db_page->get_module();

          $messages = array();
          do { $messages[] = $e->get_raw_message(); } while( $e = $e->get_previous() );
          $e = lib::create( 'exception\notice',
            sprintf(
              "Unable to compile %s for option \"%s\" in question \"%s\" on page \"%s\" in module \"%s\".\n\n%s",
              $processing,
              $db_question_option->name,
              $db_question->name,
              $db_page->name,
              $db_module->name,
              implode( "\n", $messages )
            ),
            __METHOD__,
            $e
          );
        }

        throw $e;
      }

      // determine whether the option is selected
      if( $answers ) $list[$index]['selected'] = false;

      if( is_array( $decoded_value ) )
      {
        // see if the option was selected
        $list[$index]['selected'] = false;
        foreach( $decoded_value as $item )
        {
          if( is_object( $item ) ) 
          {
            if( $record['id'] == $item->id )
            {
              $list[$index]['selected'] = true;

              // add the option data's value
              /*
              $list[$index]['value'] = $item->value;
              if(
                is_object( $item->value ) &&
                property_exists( $item->value, 'value' ) &&
                property_exists( $item->value, 'unit' )
              ) {
                $unit_list_enum = $db_qnaire->get_unit_list_enum( $record['unit_list'] );
                $lang = $question['language_code'];
                $unit = $item->value->unit;
                $list[$index]['value'] = sprintf(
                  '%s %s',
                  $item->value->value,
                  !is_null( $unit_list_enum ) &&
                  array_key_exists( $lang, $unit_list_enum ) &&
                  array_key_exists( $unit, $unit_list_enum[$lang] ) ? 
                    $unit_list_enum[$lang][$unit] : $unit
                );
              }
              */
              break;
            }
          }
          else
          {
            if( $record['id'] == $item )
            {
              $list[$index]['selected'] = true;
              break;
            }
          }
        }
      }

      if( array_key_exists( 'precondition', $record ) )
        $list[$index]['visible'] = (boolean) $expression_manager->evaluate( $record['precondition'] );
    }

    return $list;
  }
}
