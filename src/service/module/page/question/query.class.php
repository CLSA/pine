<?php
/**
 * query.class.php
 * 
 * @author Patrick Emond <emondpd@mcmaster.ca>
 */

namespace pine\service\module\page\question;
use cenozo\lib, cenozo\log, pine\util;

class query extends \cenozo\service\query
{
  /**
   * Extend parent method
   */
  protected function get_record_list()
  {
    $question_option_class_name = lib::get_class_name( 'database\question_option' );

    $list = parent::get_record_list();

    // setup the expression manager using the qnaire, answers and attributes
    $db_qnaire = $this->get_parent_record()->get_qnaire();
    $answers = $this->get_argument( 'answers', NULL );
    if( is_string( $answers ) ) $answers = util::json_decode( $answers );
    $answers = is_object( $answers ) ? (array) $answers : NULL;
    $attributes = $this->get_argument( 'attributes', NULL );
    if( is_string( $attributes ) ) $attributes = util::json_decode( $attributes );
    $attributes = is_object( $attributes ) ? (array) $attributes : NULL;
    $expression_manager = lib::create( 'business\expression_manager', $db_qnaire, $answers, $attributes );

    foreach( $list as $index => $record )
    {
      $expression_manager->process_hidden_text( $record );
      $processing = '';

      try
      {
        if( array_key_exists( 'type', $record ) && 'date' != $record['type'] )
        {
          if( array_key_exists( 'minimum', $record ) && !is_null( $record['minimum'] ) )
          {
            $processing = 'minimum';
            $list[$index]['minimum'] = $expression_manager->compile(
              $record['minimum'],
              lib::create( 'database\question', $record['id'] )
            );
          }

          if( array_key_exists( 'maximum', $record ) && !is_null( $record['maximum'] ) )
          {
            $processing = 'maximum';
            $list[$index]['maximum'] = $expression_manager->compile(
              $record['maximum'],
              lib::create( 'database\question', $record['id'] )
            );
          }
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
          $db_question = lib::create( 'database\question', $record['id'] );
          $db_page = $db_question->get_page();
          $db_module = $db_page->get_module();

          $messages = array();
          do { $messages[] = $e->get_raw_message(); } while( $e = $e->get_previous() );
          $e = lib::create( 'exception\notice',
            sprintf(
              "Unable to compile %s for question \"%s\" on page \"%s\" in module \"%s\".\n\n%s",
              $processing,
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

      if( array_key_exists( 'precondition', $record ) )
        $list[$index]['visible'] = (boolean) $expression_manager->evaluate( $record['precondition'] );
    }

    return $list;
  }
}
